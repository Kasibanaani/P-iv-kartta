"""Sivun käyttö, paikallinen tallennus, rajattu Vault ja rinnakkaismuutos."""

import base64
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
from urllib.parse import unquote, urlparse

from playwright.sync_api import expect, sync_playwright

HTML = Path(__file__).resolve().parents[1] / 'index.html'
APP = 'https://sivut.test/'
REPO = 'Kasibanaani/vault123'
API = 'https://api.github.com/repos/' + REPO
REGISTRY = 'data/sivut-lahteet.json'
PROPERTIES = 'data/sivut-vakiot.json'
DATABASE = 'data/sivut-tietokanta.json'
TRAINING = 'sivut/treeni.md'
SOURCE = 'alueet/treeni/voimadata.md'
UNRELATED = 'tieto/vanha.md'
SCOPED_PROSE = 'alueet/treeni/yleinen.md'
NEXT = 'sivut/seuranta.md'
TODAY = '2026-11-28'


def note(title, body):
    return '---\ntyyppi: tieto\notsikko: '+title+'\nluotu: '+TODAY+'\nlahde: emil\n---\n# '+title+'\n\n'+body+'\n'


def sha(text):
    return hashlib.sha1(text.encode()).hexdigest()


def setup(browser, width, height=850):
    page = browser.new_page(viewport={'width':width,'height':height}, is_mobile=width<500, has_touch=width<500)
    page.clock.set_fixed_time(datetime(2026,11,28,8,tzinfo=timezone.utc))
    errors = []
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.route(APP+'**',lambda route:route.fulfill(path=HTML,content_type='text/html; charset=utf-8'))
    return page, errors


def simulate_keyboard(page):
    page.add_init_script("""(() => {
        const viewport = new EventTarget();
        Object.assign(viewport, { scale: 1, offsetTop: 0 });
        Object.defineProperty(viewport, 'height', {
            get: () => window.innerHeight - (viewport.covered || 0)
        });
        Object.defineProperty(window, 'visualViewport', { value: viewport });
        window.resizeKeyboard = pixels => {
            viewport.covered = pixels;
            viewport.dispatchEvent(new Event('resize'));
        };
    })()""")


def open_main_view(page,label):
    page.locator('#navigation-trigger').click()
    page.locator('#navigation-menu').get_by_role('button',name=label,exact=True).click()


def create(page,title,kind='page'):
    if kind=='page':
        open_main_view(page,'Sivut')
        page.get_by_role('button',name='Uusi sivu',exact=True).last.click()
    else:
        open_main_view(page,'Muistiinpanot')
        page.get_by_role('button',name='Uusi',exact=True).click()
    page.get_by_role('textbox',name='Nimi',exact=True).fill(title)
    page.get_by_role('button',name='Luo',exact=True).click()
    return page.get_by_role('textbox',name='Muistiinpanon teksti')


def offline(browser,width):
    page, errors=setup(browser,width)
    page.goto(APP)
    expect(page.get_by_role('heading',name='Omat sivut')).to_be_visible()
    editor=create(page,'Treeni')
    editor.fill('''## Tänään
**Oma merkintä**

((määrä: =LIUKUSÄÄDIN(min = 0; max = 10; askel = 1; alku = 4; tallenna = "ei")))
((Kaksin: =määrä * 2))
((ohje: =NÄYTÄ(määrä > 5; "Anna palaa!")))
((rauha: =KYTKIN("Rauhoita ilta")))
((vastaus: =VALINTA(true; false; tyhjä = "Kirjaamatta")))
((luku: =LUKUKENTTÄ(min = 0; max = 20; alku = 6)))
((askel: =ASKELLUS(min = 0; max = 10)))
((lista: =TARKISTUSLISTA("Tiskit"; "Eväät")))
((=KOKEILU()))
((=PAINIKE("Kirjaa sarja"; KIRJAA("Penkki"; toistot = määrä))))
((Summa: =SUMMA(SARJA("Penkki"; "toistot"))))
((Viiva: =KUVAAJA(SARJA("Penkki"; "toistot"); aika = "7 päivää"; esitys = "viiva")))
((Pylväät: =KUVAAJA(SARJA("Penkki"; "toistot"); aika = "7 päivää"; esitys = "pylväät")))
''')
    page.get_by_role('button',name='Käyttötila',exact=True).click()
    expect(page.locator('main h1')).to_have_text('Treeni')
    expect(page.locator('main strong')).to_have_text('Oma merkintä')
    expect(page.locator('[data-layout="nimi:kaksin:1"] .card-value')).to_have_text('8')
    slider=page.get_by_role('slider',name='määrä')
    slider.fill('7')
    expect(page.get_by_text('Anna palaa!',exact=True)).to_be_visible()
    expect(page.locator('[data-layout="nimi:kaksin:1"] .card-value')).to_have_text('14')
    page.get_by_role('switch',name='Rauhoita ilta').check()
    page.get_by_role('button',name='Ei',exact=True).click()
    page.get_by_role('button',name='askel lisää').click()
    page.get_by_role('checkbox',name='Tiskit').check()
    expect(page.get_by_text('1 / 2',exact=True)).to_be_visible()
    page.get_by_role('button',name='Kokeile arvoja',exact=True).click()
    slider.fill('6')
    expect(page.get_by_role('button',name='Kirjaa sarja')).to_be_disabled()
    page.get_by_role('button',name='Palaa aiempiin arvoihin').click()
    expect(page.locator('[data-layout="nimi:kaksin:1"] .card-value')).to_have_text('14')
    page.get_by_role('button',name='Kirjaa sarja').click()
    expect(page.locator('[data-layout="nimi:summa:1"] .card-value')).to_have_text('7')
    expect(page.locator('[data-layout="nimi:pylväät:1"] svg rect')).to_have_count(1)
    expect(page.locator('[data-layout="nimi:viiva:1"] svg circle').first).to_be_visible()
    page.get_by_role('button',name='Kumoa',exact=True).click()
    expect(page.locator('[data-layout="nimi:summa:1"] .card-value')).to_have_text('0')
    page.get_by_role('button',name='Kirjaa sarja').click()
    page.locator('#more summary').click()
    page.get_by_role('button',name='Asettelu',exact=True).click()
    card=page.locator('[data-layout="nimi:kaksin:1"]')
    card.get_by_role('button',name='Siirrä ruutua').press('ArrowLeft')
    card.get_by_role('button',name='Muuta ruudun kokoa').press('ArrowDown')
    expect(card).to_have_attribute('style',__import__('re').compile(r'--(?:mobile-)?height:'))
    page.get_by_role('button',name='Valmis',exact=True).click()
    editor=create(page,'Salipäiväkirja','note')
    editor.fill('Vapaa teksti\n\n((' + TODAY + '; Soutu: toistot = 9))')
    page.get_by_role('button',name='Käyttötila',exact=True).click()
    expect(page.get_by_text('Vapaa teksti',exact=True)).to_be_visible()
    open_main_view(page,'Tietokanta')
    page.get_by_role('button',name='Havainnot',exact=True).click()
    expect(page.locator('tbody tr')).to_have_count(2)
    page.get_by_role('button',name='Kohteet',exact=True).click()
    page.get_by_role('button',name='Soutu',exact=True).click()
    expect(page.locator('tbody tr')).to_have_count(1)
    expect(page.locator('tbody')).to_contain_text('9')
    page.get_by_role('button',name='Suodata ja järjestä, rajauksia käytössä',exact=True).click()
    page.get_by_role('button',name='Tyhjennä',exact=True).click()
    page.get_by_role('button',name='Arvo',exact=True).click()
    expect(page.locator('tbody tr').first).to_contain_text('7')
    assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
    page.reload()
    page.get_by_role('button',name='Havainnot',exact=True).click()
    expect(page.locator('tbody tr')).to_have_count(2)
    assert not errors, errors
    page.close()


def database_values(browser,width):
    page,errors=setup(browser,width)
    page.goto(APP)
    editor=create(page,'Kahvilaskuri')
    editor.fill('''((Vakioluku: =VAKIO("Kahvi"; "hinta")))
((Yhteinen: =HAVAINTO("Kahvi"; "hinta")))
((Historiallinen: =HAVAINTO("Kahvi"; "hinta"; "2026-11-28")))
((Havaintojen määrä: =MÄÄRÄ(SARJA("Kahvi"; "hinta"))))
((28.11.2026; Kahvi: hinta = 2))
((28.11.2026; Kahvi: hinta = 2))
((28.11.2026 klo 08.30; Kahvi: hinta = 3))
((Kahvi: paahto = "Tumma"))
((Tee: vahvuus = 2))
((Tee: vahvuus = 3))''')
    page.get_by_role('button',name='Käyttötila',exact=True).click()
    open_main_view(page,'Tietokanta')
    expect(page.get_by_role('button',name='Arvot',exact=True)).to_have_attribute('aria-pressed','true')
    expect(page.locator('.matrix-table tbody tr')).to_have_count(2)
    expect(page.locator('.matrix-pager')).to_be_hidden()
    expect(page.get_by_role('button',name='Kahvi · paahto · Tumma',exact=True)).to_be_visible()
    expect(page.get_by_role('button',name='Tee · vahvuus · Useita arvoja',exact=True)).to_be_visible()
    search=page.get_by_role('searchbox',name='Hae kohdetta, muuttujaa tai arvoa')
    assert search.bounding_box()['width']>=52
    search.fill('paahto')
    expect(page.locator('.matrix-table thead th')).to_have_count(2)
    search.fill('Kahvi')
    expect(page.locator('.matrix-table tbody tr')).to_have_count(1)
    search.fill('')

    def add(kind,label,name):
        page.get_by_label('Lisää tietokantaan',exact=True).click()
        page.get_by_role('button',name=kind).click()
        page.get_by_role('textbox',name=label,exact=True).fill(name)
        page.get_by_role('button',name='Lisää',exact=True).click()

    add('Lisää rivi','Kohde','Mehu')
    add('Lisää sarake','Muuttuja','Saatavilla')
    add('Lisää rivi','Kohde','  mEHU ')
    expect(page.get_by_role('dialog')).to_be_visible()
    page.get_by_role('button',name='Sulje',exact=True).click()
    expect(page.locator('.matrix-table tbody tr')).to_have_count(3)

    def change(button_label,field_label,value,finish='Enter'):
        page.get_by_role('button',name=button_label,exact=True).click()
        field=page.get_by_role('textbox',name=field_label,exact=True)
        expect(field).to_be_focused()
        field.fill(value)
        if finish:
            field.press(finish)
        else:
            page.get_by_role('heading',name='Tietokanta').click()

    change('Mehu · Saatavilla · Tyhjä','Mehu · Saatavilla','false')
    expect(page.get_by_role('button',name='Mehu · Saatavilla · Ei',exact=True)).to_be_visible()
    change('Kahvi · hinta · Tyhjä','Kahvi · hinta','7,50',None)
    expect(page.get_by_role('button',name='Kahvi · hinta · 7,5',exact=True)).to_be_visible()
    change('Kahvi · hinta · 7,5','Kahvi · hinta','10','Escape')
    change('Tee · vahvuus · Useita arvoja','Tee · vahvuus','4')
    page.reload()
    expect(page.get_by_role('button',name='Tee · vahvuus · 4',exact=True)).to_be_visible()
    expect(page.get_by_role('button',name='Mehu · Saatavilla · Ei',exact=True)).to_be_visible()

    def calculator():
        open_main_view(page,'Sivut')
        page.get_by_role('button',name='Kahvilaskuri',exact=True).click()

    calculator()
    for name,value in [('vakioluku','7,5'),('yhteinen','7,5'),('historiallinen','3'),('havaintojen määrä','3')]:
        expect(page.locator(f'[data-layout="nimi:{name}:1"] .card-value')).to_have_text(value)
    open_main_view(page,'Tietokanta')
    change('Kahvi · hinta · 7,5','Kahvi · hinta','0')
    calculator()
    expect(page.locator('[data-layout="nimi:yhteinen:1"] .card-value')).to_have_text('0')
    open_main_view(page,'Tietokanta')
    change('Tee · vahvuus · 4','Tee · vahvuus','')
    expect(page.get_by_role('button',name='Tee · vahvuus · Tyhjä',exact=True)).to_be_visible()
    page.get_by_role('button',name='Havainnot',exact=True).click()
    expect(page.locator('tbody tr')).to_have_count(6)
    assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
    assert not errors,errors
    page.close()


def database_pagination(browser,width):
    page,errors=setup(browser,width,568 if width==320 else 850)
    simulate_keyboard(page)
    page.goto(APP)
    page.wait_for_function('state.ready')
    properties={
        'version':1,
        'subjects':[f'Kohde {number}' for number in range(1,169)],
        'variables':[f'Muuttuja {number}' for number in range(1,36)],
        'values':[],
    }
    page.evaluate('data => stage(PROPERTIES, JSON.stringify(data))',properties)
    open_main_view(page,'Tietokanta')
    rows=page.get_by_role('group',name='Rivit',exact=True)
    columns=page.get_by_role('group',name='Sarakkeet',exact=True)
    previous_rows=rows.get_by_role('button',name='Edelliset rivit')
    next_rows=rows.get_by_role('button',name='Seuraavat rivit')
    previous_columns=columns.get_by_role('button',name='Edelliset sarakkeet')
    next_columns=columns.get_by_role('button',name='Seuraavat sarakkeet')

    expect(rows.get_by_label('Sivutussuunta: Rivit 1/4',exact=True)).to_be_visible()
    expect(previous_rows).to_be_disabled()
    title=page.get_by_role('heading',name='Tietokanta',exact=True)
    expect(title).to_have_count(1)
    expect(page.locator('header').get_by_role('heading',name='Tietokanta')).to_be_visible()
    title_box=title.bounding_box()

    table=page.locator('.matrix-wrap')
    add=page.get_by_label('Lisää tietokantaan',exact=True)
    views=page.get_by_label('Tallennetut näkymät',exact=True)
    controls=[page.locator('#navigation-trigger'),add,views,rows]
    if width<500:
        controls.append(page.locator('#more summary'))
    boxes=[control.bounding_box() for control in controls]
    assert all(0<=box['x'] and box['x']+box['width']<=width for box in boxes)
    assert all(left['x']+left['width']<=right['x'] for left,right in zip(boxes,boxes[1:]))
    assert max(box['y'] for box in boxes)-min(box['y'] for box in boxes)<=2
    assert table.bounding_box()['y']+table.bounding_box()['height'] <= page.locator('#dock').bounding_box()['y']-4
    assert page.locator('#main').evaluate('node => node.scrollHeight === node.clientHeight && node.clientWidth === innerWidth')
    table.evaluate('node => { node.scrollTop=240; node.scrollLeft=75; }')
    assert table.evaluate('node => [node.scrollTop, node.scrollLeft]')==[240,75]

    def layout():
        return page.evaluate("""() => {
            const bounds=['header','.matrix-wrap','.matrix-pager','#dock']
              .map(selector=>document.querySelector(selector).getBoundingClientRect().toJSON());
            const table=document.querySelector('.matrix-wrap');
            return [bounds,document.querySelector('#main').scrollTop,table.scrollTop,table.scrollLeft];
        }""")

    fixed=layout()
    if width>=500:
        page.mouse.move(title_box['x']+10,title_box['y']+10)
        page.mouse.wheel(0,500)
    page.get_by_role('button',name='Suodata arvoja',exact=True).click()
    dialog=page.get_by_role('dialog')
    expect(dialog).to_be_visible()
    assert layout()==fixed
    dialog.get_by_role('button',name='Sulje',exact=True).click()
    assert layout()==fixed

    add.click()
    expect(page.get_by_role('button',name='Lisää sarake',exact=True)).to_be_visible()
    assert layout()==fixed
    add.press('Escape')
    views.click()
    expect(page.get_by_text('168 kohdetta · 35 muuttujaa',exact=True)).to_be_visible()
    new_view=page.get_by_role('button',name='Uusi näkymä',exact=True)
    expect(new_view).to_be_visible()
    assert layout()==fixed
    new_view.click()
    dialog.get_by_role('textbox',name='Näkymän nimi').focus()
    page.evaluate('resizeKeyboard(245)')
    expect(page.locator('html')).to_have_class('keyboard-open')
    assert layout()==fixed
    dialog.get_by_role('button',name='Sulje',exact=True).click()
    assert layout()==fixed
    page.evaluate('resizeKeyboard(0)')
    expect(page.locator('html')).not_to_have_class('keyboard-open')

    next_rows.press('Enter')
    expect(rows.get_by_label('Sivutussuunta: Rivit 2/4',exact=True)).to_be_visible()
    expect(next_rows).to_be_focused()
    expect(page.get_by_role('rowheader',name='Kohde 51',exact=True)).to_be_visible()
    rows.get_by_label('Sivutussuunta: Rivit 2/4',exact=True).click()
    page.get_by_role('button',name='Sarakkeet 1/2',exact=True).click()
    expect(previous_columns).to_be_disabled()
    next_columns.press('Enter')
    expect(columns.get_by_label('Sivutussuunta: Sarakkeet 2/2',exact=True)).to_be_visible()
    expect(page.get_by_role('columnheader',name='Muuttuja 21',exact=True)).to_be_visible()
    expect(page.get_by_role('rowheader',name='Kohde 51',exact=True)).to_be_visible()
    expect(next_columns).to_be_disabled()
    expect(previous_columns).to_be_focused()
    if width<500:
        previous_columns.tap()
    else:
        previous_columns.click()
    columns.get_by_label('Sivutussuunta: Sarakkeet 1/2',exact=True).click()
    page.get_by_role('button',name='Rivit 2/4',exact=True).click()
    previous_rows.press('Enter')
    expect(rows.get_by_label('Sivutussuunta: Rivit 1/4',exact=True)).to_be_visible()

    search=page.get_by_role('searchbox',name='Hae kohdetta, muuttujaa tai arvoa')
    search.fill('Muuttuja 21')
    expect(columns).to_be_hidden()
    expect(rows).to_be_visible()
    search.fill('Kohde 168')
    expect(rows).to_be_hidden()
    expect(columns).to_be_visible()
    for label in ('Havainnot','Kohteet','Muuttujat'):
        page.get_by_role('button',name=label,exact=True).click()
        expect(page.locator('.database-result-count')).to_be_visible()
        expect(add).to_be_hidden()
        assert page.locator('#main').evaluate('node => node.scrollHeight === node.clientHeight')
    assert not errors,errors
    page.close()


def database_groups(browser,width):
    page,errors=setup(browser,width)
    page.goto(APP)
    editor=create(page,'Ostoslaskuri')
    editor.fill("""((Omena: energia (kcal) = 52; hinta = 2))
((Päärynä: energia (kcal) = 57; hinta = 3))
((Talouspaperi: hinta = 10))
((28.11.2026; Omena: kpl = 4))
((28.11.2026; Päärynä: kpl = 6))
((28.11.2026; Talouspaperi: kpl = 30))
((Hinnat: =SUMMA(VAKIOT("Ostokset"; "hinta"))))
((Havainnot: =SUMMA(SARJA("Ostokset"; "kpl"))))
((Vanha ryhmä: =RYHMÄ("Omena"; "Talouspaperi")))
((Vanha: =SUMMA(SARJA("Vanha ryhmä"; "kpl"))))""")
    page.get_by_role('button',name='Käyttötila',exact=True).click()
    open_main_view(page,'Tietokanta')
    menu=page.get_by_label('Tallennetut näkymät',exact=True)
    dialog=page.get_by_role('dialog')
    table=page.locator('.matrix-table')
    expect(table.locator('tbody tr')).to_have_count(3)
    menu.click()
    page.get_by_role('button',name='Hallitse ryhmiä',exact=True).click()
    dialog.get_by_role('button',name='Uusi ryhmä',exact=True).click()
    dialog.get_by_role('textbox',name='Ryhmän nimi').fill('Ostokset')
    find=dialog.get_by_role('searchbox',name='Hae kohdetta',exact=True)
    find.fill('om')
    dialog.get_by_role('checkbox',name='Omena',exact=True).check()
    find.fill('pää')
    dialog.get_by_role('checkbox',name='Päärynä',exact=True).check()
    dialog.get_by_role('button',name='Tallenna ryhmä',exact=True).click()

    def choose_group():
        dialog.get_by_role('combobox',name='Ryhmä',exact=True).click()
        page.get_by_role('option',name='Ostokset',exact=True).click()

    page.get_by_role('button',name='Suodata arvoja',exact=True).click()
    choose_group()
    dialog.get_by_role('button',name='Käytä',exact=True).click()
    expect(table.locator('tbody tr')).to_have_count(2)
    expect(table.get_by_role('rowheader',name='Talouspaperi')).to_have_count(0)
    page.get_by_role('button',name='Havainnot',exact=True).click()
    page.get_by_role('button',name='Suodata ja järjestä',exact=True).click()
    choose_group()
    dialog.get_by_role('button',name='Käytä',exact=True).click()
    expect(page.locator('tbody tr')).to_have_count(6)
    expect(page.locator('tbody')).not_to_contain_text('Talouspaperi')
    page.get_by_role('button',name='Arvot',exact=True).click()

    menu.click()
    page.get_by_role('button',name='Uusi näkymä',exact=True).click()
    dialog.get_by_role('textbox',name='Näkymän nimi').fill('Ravintoarvot')
    dialog.get_by_role('textbox',name='Hakuehto').fill('Omena')
    dialog.get_by_role('checkbox',name='Kaikki sarakkeet',exact=True).uncheck()
    dialog.get_by_role('checkbox',name='hinta',exact=True).uncheck()
    dialog.get_by_role('checkbox',name='kpl',exact=True).uncheck()
    dialog.get_by_role('button',name='Tallenna',exact=True).click()
    expect(table.locator('tbody tr')).to_have_count(1)
    expect(table.get_by_role('rowheader',name='Omena')).to_be_visible()
    expect(table.get_by_role('columnheader')).to_have_count(2)
    expect(table.get_by_role('columnheader',name='energia (kcal)')).to_have_count(1)
    menu.click()
    page.get_by_role('button',name='Kaikki arvot',exact=True).click()
    expect(table.locator('tbody tr')).to_have_count(3)
    open_main_view(page,'Sivut')
    page.get_by_role('button',name='Ostoslaskuri',exact=True).click()
    for name,value in [('hinnat','5'),('havainnot','10'),('vanha','34')]:
        expect(page.locator(f'[data-layout="nimi:{name}:1"] .card-value')).to_have_text(value)
    open_main_view(page,'Tietokanta')
    page.wait_for_function('dbGet("drafts",DATABASE).then(Boolean)')
    page.reload()
    menu.click()
    page.get_by_role('button',name='Ravintoarvot',exact=True).click()
    expect(table.locator('tbody tr')).to_have_count(1)
    expect(table.get_by_role('columnheader')).to_have_count(2)
    assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
    assert not errors,errors
    page.close()


def vault_works(browser):
    folder='alueet/treeni/'
    files={
        REGISTRY:json.dumps({'paths':[],'folders':[folder],'pages':[]}),
        TRAINING:note('Treeni','((Kirjattu: =SUMMA(SARJA("Penkki"; "toistot"))))\n((=PAINIKE("Kirjaa sarja"; KIRJAA("Penkki"; toistot = 2))))'),
        NEXT:note('Seuranta','((Jaettu: =[[treeni]].kirjattu))\n((Vakiopaino: =VAKIO("Penkki"; "paino")))'),
        PROPERTIES:json.dumps({'version':1,'subjects':[],'variables':[],'values':[['Penkki','paino',40]]}),
        DATABASE:json.dumps({'version':1,'groups':[{'id':'voima','name':'Voimaliikkeet','subjects':['Penkki']}],
                             'views':[{'id':'voima','name':'Voima','group':'voima','columns':['paino'],'query':''}]}),
        SOURCE:note('Voimadata','Tämä yleinen proosa ei kuulu välimuistiin.\n\n((' + TODAY + '; Penkki: toistot = 11))'),
        UNRELATED:note('Vanhaa proosaa','Tätä polkua ei haeta.'),
        SCOPED_PROSE:note('Yleinen proosa','Tätä ei tuoda tietokantaan.'),
    }
    page,errors=setup(browser,390)
    reads=[]
    def respond(route):
        request=route.request
        method=request.method
        path=unquote(urlparse(request.url).path.split(REPO)[-1])
        if path=='': result={'private':True,'full_name':REPO}
        elif path=='/git/trees/main':
            result={'truncated':False,'tree':[{'type':'blob','path':name,'sha':sha(text),'size':len(text)} for name,text in files.items()]}
        elif path.startswith('/git/blobs/'):
            found=next((name for name,text in files.items() if sha(text)==path.rsplit('/',1)[-1]),None)
            if not found:return route.fulfill(status=404,json={})
            reads.append(found)
            result={'content':base64.b64encode(files[found].encode()).decode(),'encoding':'base64'}
        elif path.startswith('/contents/'):
            file=path[len('/contents/'):]
            if method=='PUT':
                payload=request.post_data_json
                if (file in files and payload.get('sha') != sha(files[file])) or (file not in files and payload.get('sha')):
                    return route.fulfill(status=409,json={})
                files[file]=base64.b64decode(payload['content']).decode()
                result={'content':{'sha':sha(files[file])}}
            elif file in files:
                result={'sha':sha(files[file]), 'encoding':'base64','content':base64.b64encode(files[file].encode()).decode()}
            else:return route.fulfill(status=404,json={})
        else:raise AssertionError(path)
        route.fulfill(status=200,json=result,headers={'access-control-allow-origin':'*'})
    page.route(API+'**',respond)
    page.goto(APP)
    page.get_by_role('button',name='Yhdistä Vault').click()
    page.get_by_role('textbox',name='GitHub-token').fill('test-token')
    page.get_by_role('button',name='Yhdistä',exact=True).click()
    expect(page.get_by_text('Haettu klo',exact=False)).to_be_visible()
    assert UNRELATED not in reads
    assert {REGISTRY,DATABASE,TRAINING,NEXT,SOURCE,SCOPED_PROSE}.issubset(reads)
    page.get_by_role('button',name='Sulje',exact=True).click()
    open_main_view(page,'Tietokanta')
    page.get_by_label('Tallennetut näkymät',exact=True).click()
    page.get_by_role('button',name='Voima',exact=True).click()
    expect(page.locator('.matrix-table tbody tr')).to_have_count(1)
    expect(page.locator('.matrix-table thead th')).to_have_count(2)
    page.get_by_label('Tallennetut näkymät',exact=True).click()
    page.get_by_role('button',name='Muokkaa näkymää',exact=True).click()
    page.get_by_role('textbox',name='Näkymän nimi').fill('Oma voima')
    page.get_by_role('button',name='Tallenna',exact=True).click()
    page.evaluate('synchronize(true)')
    page.wait_for_function('state.drafts.size === 0')
    assert json.loads(files[DATABASE])['views'][0]['name']=='Oma voima'
    assert page.evaluate("!currentFile(%s).text && !!currentFile(%s).projection" %(json.dumps(SOURCE),json.dumps(SOURCE)))
    assert not page.evaluate('!!currentFile('+json.dumps(SCOPED_PROSE)+')')
    open_main_view(page,'Sivut')
    page.get_by_role('button',name='Seuranta',exact=True).click()
    expect(page.locator('[data-layout="nimi:jaettu:1"] .card-value')).to_have_text('11')
    expect(page.locator('[data-layout="nimi:vakiopaino:1"] .card-value')).to_have_text('40')
    open_main_view(page,'Tietokanta')
    page.get_by_role('button',name='Penkki · paino · 40',exact=True).click()
    property_cell=page.get_by_role('textbox',name='Penkki · paino',exact=True)
    property_cell.fill('42')
    property_cell.press('Enter')
    page.evaluate('synchronize(true)')
    page.wait_for_function('state.drafts.size === 0')
    assert json.loads(files[PROPERTIES])['values']==[['Penkki','paino',42]]
    open_main_view(page,'Sivut')
    page.get_by_role('button',name='Treeni',exact=True).click()
    page.get_by_role('button',name='Kirjaa sarja').click()
    expect(page.locator('[data-layout="nimi:kirjattu:1"] .card-value')).to_have_text('13')
    open_main_view(page,'Sivut')
    page.get_by_role('button',name='Seuranta',exact=True).click()
    expect(page.locator('[data-layout="nimi:jaettu:1"] .card-value')).to_have_text('13')
    page.wait_for_function('state.drafts.size === 0')
    assert 'toistot = 2' in files[TRAINING]
    files[SOURCE]=files[SOURCE].replace('toistot = 11','toistot = 12')
    page.evaluate('synchronize(true)')
    expect(page.locator('[data-layout="nimi:jaettu:1"] .card-value')).to_have_text('14')
    assert reads.count(SCOPED_PROSE)==1
    page.get_by_role('button',name='Muokkaa',exact=True).click()
    editor=page.get_by_role('textbox',name='Muistiinpanon teksti')
    editor.fill('Oma uusi versio')
    files[NEXT]=files[NEXT].replace('Jaettu','Holvin uusi versio')
    page.evaluate('synchronize(true)')
    page.wait_for_function('state.conflicts.size === 1')
    assert 'Holvin uusi versio' in files[NEXT]
    assert page.evaluate('state.drafts.get('+json.dumps(NEXT)+').text.includes("Oma uusi versio")')
    assert not errors, errors
    page.close()


def compact_layout(browser, width, screenshot=None):
    page, errors = setup(browser, width)
    simulate_keyboard(page)
    page.goto(APP)
    expect(page.locator('html')).to_have_attribute('data-theme', 'hiillos')
    assert page.locator('meta[name=viewport]').get_attribute('content').find('maximum-scale=1') >= 0
    editor = create(page, 'Treeni ja palautuminen')
    paragraphs = [f'Kirjaus {i}: tänään harjoittelin rauhallisesti ja tarkastelin edellisen viikon harjoittelua.'
                  for i in range(42)]
    editor.fill((chr(10)*2).join(['## Tämän päivän treeni', *paragraphs, '((viimeinen: =8*65))']))
    page.get_by_role('button', name='Käyttötila', exact=True).click()
    page.locator('main').evaluate('node => { node.scrollTop = 535; }')
    previous = page.locator('main').evaluate('node => node.scrollTop')
    assert previous > 0
    page.get_by_role('button', name='Muokkaa', exact=True).click()
    editor = page.get_by_role('textbox', name='Muistiinpanon teksti')
    expect(editor).to_be_visible()
    assert editor.evaluate('node => node.scrollTop') > 0
    expect(page.get_by_role('button', name='Lisää elementti')).to_be_visible()
    editor.focus()
    before = editor.bounding_box()
    top_before = page.locator('header').bounding_box()
    page.evaluate('resizeKeyboard(315)')
    expect(page.locator('html')).to_have_class('keyboard-open')
    after = editor.bounding_box()
    top_after = page.locator('header').bounding_box()
    assert top_before == top_after
    assert abs(before['y'] - after['y']) <= 1
    assert after['height'] < before['height'] - 220
    assert after['y'] + after['height'] <= 850 - 315
    assert page.evaluate('scrollY') == 0
    assert page.get_by_role('navigation').is_hidden()
    if width<500:
        modes=page.get_by_role('button',name='Käyttötila',exact=True).bounding_box()
        plus=page.get_by_role('button',name='Lisää elementti',exact=True).bounding_box()
        assert 440 < modes['y'] == plus['y'] and modes['y']+modes['height'] <= 850-315
    page.evaluate('resizeKeyboard(0)')
    expect(page.locator('html')).not_to_have_class('keyboard-open')
    assert abs(editor.bounding_box()['height'] - before['height']) <= 1
    page.get_by_role('button', name='Käyttötila', exact=True).click()
    assert abs(page.locator('main').evaluate('node => node.scrollTop') - previous) <= 2
    page.locator('main').evaluate('node => { node.scrollTop = 0; }')
    page.locator('#more summary').click()
    page.get_by_role('button', name='Vault', exact=True).click()
    page.locator('input[type=password]').focus()
    dialog = page.get_by_role('dialog')
    original_modal = page.locator('#modal-panel').bounding_box()
    page.evaluate('resizeKeyboard(315)')
    expect(page.locator('html')).to_have_class('keyboard-open')
    current_modal = page.locator('#modal-panel').bounding_box()
    assert current_modal['y'] + current_modal['height'] <= 850 - 315
    if width < 580:
        assert abs(current_modal['y'] - original_modal['y']) <= 1
    assert page.evaluate('scrollY') == 0
    page.evaluate('resizeKeyboard(0)')
    font=page.locator('main h1').evaluate('node=>getComputedStyle(node).fontFamily')
    theme=page.get_by_role('combobox',name='Teema')
    theme.click()
    page.get_by_role('option',name='Lehto',exact=True).click()
    expect(page.locator('html')).to_have_attribute('data-theme','lehto')
    assert page.locator('main h1').evaluate('node=>getComputedStyle(node).fontFamily')==font
    page.get_by_role('button',name='Sammal',exact=True).click()
    expect(page.locator('html')).to_have_attribute('data-accent','moss')
    theme.click()
    theme.press('End')
    theme.press('Enter')
    expect(page.locator('html')).to_have_attribute('data-theme','hiillos')
    expect(page.locator('html')).to_have_attribute('data-accent','base')
    theme.click()
    theme.press('Escape')
    expect(page.get_by_role('dialog')).to_be_visible()
    page.get_by_role('button',name='Sulje',exact=True).click()
    if screenshot:
        page.screenshot(path=screenshot)
    assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
    assert not errors, errors
    page.close()


def authoring(browser,width):
    page,errors=setup(browser,width)
    page.goto(APP)
    page.get_by_role('button',name='Pikaopas').click()
    page.get_by_role('searchbox',name='Hae oppaasta').fill('liukusäädin')
    page.get_by_text('Liukusäädin',exact=True).click()
    expect(page.locator('.guide-topic[open] pre')).to_contain_text('LIUKUSÄÄDIN')
    page.get_by_role('button',name='Sulje',exact=True).click()
    editor=create(page,'Pieni laskuri')
    page.get_by_role('textbox',name='Otsikko').fill('')
    editor.fill('Ensimmäinen luonnos')
    assert page.evaluate('bodyOf(currentFile(view.path))')=='Ensimmäinen luonnos'
    page.get_by_role('textbox',name='Otsikko').fill('Pieni laskuri')
    editor.fill('Alku\n\nLoppu')
    editor.evaluate('x=>x.setSelectionRange(5,5)')
    plus=page.get_by_role('button',name='Lisää elementti',exact=True)
    for item in ['Liukusäädin','Pudotusvalikko','Liukusäädin']:
        plus.click()
        page.get_by_role('searchbox',name='Hae elementtiä').fill(item)
        page.get_by_role('button',name=item,exact=True).click()
    value=editor.input_value()
    assert value.startswith('Alku\n') and value.endswith('Loppu') and 'määrä_2:' in value
    assert page.evaluate('bodyOf(currentFile(view.path))')==value
    editor.fill(value+'\n((alkuarvo: =LIUKUSÄÄDIN(min = 0; max = 10; alku = 4)))\n((Tupla: =alkuarvo * 2))')
    page.get_by_role('button',name='Käyttötila',exact=True).click()
    expect(page.locator('[data-layout="nimi:tupla:1"] .card-value')).to_have_text('8')
    expect(page.get_by_role('slider')).to_have_count(3)
    combo=page.get_by_role('combobox',name='vuoro')
    combo.click()
    combo.click()
    expect(combo).to_have_attribute('aria-expanded','false')
    combo.click()
    page.get_by_role('option',name='Ilta').click()
    expect(combo).to_have_text('Ilta')
    page.locator('#more summary').click()
    page.get_by_role('button',name='Asettelu',exact=True).click()
    card=page.locator('.card').first
    card.locator('summary').click()
    page.get_by_role('button',name='Muotoilu',exact=True).click()
    page.get_by_role('combobox',name='Pinta').click()
    page.get_by_role('option',name='Kanerva').click()
    page.get_by_role('dialog').get_by_role('button',name='Valmis',exact=True).click()
    expect(card).to_have_attribute('data-color','heather')
    assert page.evaluate("""() => {
      const wheel=(node,x,y)=>node.dispatchEvent(new WheelEvent('wheel',{deltaX:x,deltaY:y,bubbles:true,cancelable:true}));
      const box=document.createElement('div');box.style='width:50px;overflow-x:auto';box.innerHTML='<div style="width:200px">Testi</div>';document.body.append(box);
      const ok=!wheel(document.body,-8,0)&&wheel(document.body,2,11)&&wheel(box,8,0)&&!wheel(box,-8,0);
      box.remove();return ok;
    }""")
    page.reload()
    expect(page.get_by_role('slider')).to_have_count(3)
    expect(page.locator('.card').first).to_have_attribute('data-color','heather')
    assert not errors,errors
    page.close()


def dock_and_dismiss(browser,width):
    page,errors=setup(browser,width)
    page.goto(APP)
    mobile=width<500

    def tap_at(loc):
        box=loc.bounding_box()
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        (page.touchscreen.tap if mobile else page.mouse.click)(x,y)

    navigation=page.locator('#navigation-trigger')
    open_main_view(page,'Sivut')
    tap_at(navigation)
    expect(page.locator('#page-menu')).to_be_hidden()
    expect(page.get_by_role('heading',name='Omat sivut')).to_be_visible()
    open_main_view(page,'Tietokanta')
    expect(page.get_by_role('heading',name='Tietokanta')).to_be_visible()
    toggle=page.get_by_role('group',name='Tietokannan näkymä')
    page.get_by_role('button',name='Havainnot',exact=True).click()
    search=page.get_by_role('searchbox',name='Suodata havaintoja')
    filters=page.get_by_role('button',name='Suodata ja järjestä',exact=True)
    boxes=[item.bounding_box() for item in (toggle,search,filters)]
    centers=[b['y']+b['height']/2 for b in boxes]
    assert max(centers)-min(centers)<=2
    assert all(0<=b['x'] and b['x']+b['width']<=width for b in boxes)
    assert (centers[0]>700)==mobile
    assert search.bounding_box()['width']>=52
    search.fill('abc')
    page.get_by_role('button',name='Kohteet',exact=True).click()
    expect(search).to_have_value('abc')
    page.locator('#more summary').click()
    tap_at(navigation)
    expect(page.locator('#more')).not_to_have_attribute('open','')
    expect(page.locator('#navigation-menu')).not_to_have_attribute('open','')
    expect(page.get_by_role('heading',name='Tietokanta')).to_be_visible()
    filters.click()
    dlg=page.get_by_role('dialog')
    combo=dlg.get_by_role('combobox',name='Kohde')
    combo.click()
    # A single tap at the backdrop closes the upper choice layer first.
    tap_at(navigation)
    expect(combo).to_have_attribute('aria-expanded','false')
    expect(dlg).to_be_visible()
    tap_at(navigation)
    expect(dlg).to_be_hidden()
    expect(page.get_by_role('heading',name='Tietokanta')).to_be_visible()
    open_main_view(page,'Muistiinpanot')
    expect(page.get_by_role('heading',name='Datamuistiinpanot')).to_be_visible()
    new=page.get_by_role('button',name='Uusi',exact=True)
    notes_search=page.get_by_role('searchbox',name='Hae datamuistiinpanoista')
    assert (new.bounding_box()['y']>700)==mobile
    assert (notes_search.bounding_box()['y']>700)==mobile
    new.click()
    # Tapping an ordinary part of the dialog keeps it open.
    tap_at(dlg.get_by_role('heading'))
    expect(dlg).to_be_visible()
    tap_at(navigation)
    expect(dlg).to_be_hidden()
    expect(page.get_by_role('heading',name='Datamuistiinpanot')).to_be_visible()
    assert not errors,errors
    page.close()


def dock_during_refresh(browser,width):
    page,errors=setup(browser,width)
    simulate_keyboard(page)
    page.goto(APP+'#tietokanta')
    add=page.get_by_label('Lisää tietokantaan',exact=True)
    expect(add).to_be_visible()
    table=page.locator('.matrix-wrap')
    props={'version':1,'subjects':[f'Kohde {i}' for i in range(1,51)],
           'variables':['Hinta'],'values':[]}
    touch=page.context.new_cdp_session(page) if width<500 and browser.browser_type.name=='chromium' else None

    def press(loc):
        loc.click(trial=True)
        box=loc.bounding_box()
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        if touch:
            touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        else:
            page.mouse.move(x,y)
            page.mouse.down()

    def release():
        if touch:
            touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            page.mouse.up()

    def tap(loc):
        (loc.tap if width<500 else loc.click)()

    # Model a Vault pull finishing while the dock button is held down.
    press(add)
    page.evaluate('data => { stage(PROPERTIES, JSON.stringify(data)); refreshFromData(); }',props)
    release()
    row=page.get_by_role('button',name='Lisää rivi',exact=True)
    expect(row).to_be_visible(timeout=1500)
    press(row)
    page.evaluate('refreshFromData()')
    release()
    dialog=page.get_by_role('dialog',name='Lisää rivi')
    expect(dialog).to_be_visible(timeout=1500)
    dialog.get_by_role('button',name='Sulje').click()
    expect(table.get_by_role('rowheader',name='Kohde 1',exact=True)).to_be_visible()

    # A scroll away from a dock menu closes it and keeps the next control usable.
    tap(add)
    expect(row).to_be_visible()
    if touch:
        box=table.bounding_box()
        x,y=round(box['x']+box['width']*.65),round(box['y']+box['height']*.55)
        touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        for offset in (35,70,105,140):
            touch.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y-offset}]})
        release()
        touch.detach()
    elif width<500:
        table.evaluate('node => { node.scrollTop=170; }')
    else:
        box=table.bounding_box()
        page.mouse.move(box['x']+box['width']*.65,box['y']+box['height']*.55)
        page.mouse.wheel(0,170)
    expect(row).to_be_hidden(timeout=1500)
    assert table.evaluate('node => node.scrollTop')>0
    page.wait_for_function('scrollTimer === 0')
    views=page.get_by_label('Tallennetut näkymät',exact=True)
    tap(views)
    expect(page.get_by_role('button',name='Uusi näkymä',exact=True)).to_be_visible()
    tap(add)
    expect(page.get_by_role('button',name='Uusi näkymä',exact=True)).to_be_hidden()
    expect(row).to_be_hidden()
    tap(add)
    expect(row).to_be_visible()
    # A keyboard covering the dock also clears its open menu.
    page.get_by_role('searchbox',name='Hae kohdetta, muuttujaa tai arvoa').focus()
    page.evaluate('resizeKeyboard(245)')
    expect(add).to_be_hidden()
    page.evaluate('resizeKeyboard(0)')
    expect(add).to_be_visible()
    expect(row).to_be_hidden()
    tap(views)
    expect(page.get_by_role('button',name='Uusi näkymä',exact=True)).to_be_visible()
    assert not errors,errors
    page.close()


with sync_playwright() as playwright:
    browser=playwright.webkit.launch() if os.environ.get('SIVUT_WEBKIT') else playwright.chromium.launch(executable_path=os.environ.get('SIVUT_CHROMIUM') or None,args=['--no-sandbox'])
    for width in (320,390,1440):
        offline(browser,width)
        database_values(browser,width)
        database_groups(browser,width)
        print(f'Paikallinen käyttö {width} px OK')
    for width in (320,390,1280,1440):
        database_pagination(browser,width)
        dock_and_dismiss(browser,width)
        dock_during_refresh(browser,width)
        authoring(browser,width)
        compact_layout(browser,width,os.environ.get('SIVUT_SCREENSHOT') if width==390 else None)
        print(f'Tiivis näkymä ja simuloitu näppäimistö {width} px OK')
    vault_works(browser)
    print('Rajattu Vault, sivuviittaus, synkka ja rinnakkaismuutos OK')
    browser.close()
