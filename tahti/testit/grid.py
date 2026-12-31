"""Taulukkoeditorin käyttö selaimessa. Vain eristettyä esimerkkidataa."""
import os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    url=os.environ['TAHTI_URL']
    for w in map(int,sys.argv[1:]):
        p=browser.new_page(viewport={'width':w,'height':568 if w==320 else 845},has_touch=w<960,is_mobile=w<960,locale='fi-FI',timezone_id='Europe/Helsinki',reduced_motion='reduce')
        p.add_init_script("if (!localStorage.getItem('seuranta-v1-mode')) localStorage.setItem('seuranta-v1-mode','sample')")
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
        p.set_default_timeout(6000)
        def button(name):return p.get_by_role('button',name=name,exact=True).last
        def c(name):button(name).click()
        def f(name):return p.get_by_label(name,exact=True).last
        def stored():return p.evaluate('JSON.parse(localStorage.getItem("seuranta-v1-mode-sample")).tree')
        def paste(el,text):
            el.evaluate("""(el,text)=>{const d=new DataTransfer()
                d.setData('text/plain',text)
                el.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:d}))
            }""",text)
        def check(name):
            assert not errors,errors
            assert not p.locator('dialog[open]').count()
            assert p.evaluate("""['html','.detail-scroll','.grid-top','.grid-split'].every(s=>{
                const el=document.querySelector(s)
                return !el||el.clientWidth>=el.scrollWidth-1
            })"""),name
            if os.environ.get('TAHTI_SHOTS'):
                p.screenshot(path=os.environ['TAHTI_SHOTS']+'/grid-'+name+str(w)+'.png')
        try:
            p.goto(url)
            c('Seurattavat')
            pos=p.locator('.table-window')
            pos.wait_for()
            assert not button('Tallenna muutokset').count()
            # Vertical and horizontal overflow belong to the table, never to the page.
            overflow=pos.evaluate('e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]')
            assert overflow[1]>0,overflow
            pos.evaluate('e=>e.scrollTo(e.scrollWidth,e.scrollHeight)')
            assert pos.evaluate('e=>[e.scrollLeft,e.scrollTop]')==overflow
            pos.evaluate('e=>e.scrollTo(0,0)')
            assert pos.evaluate('e=>[e.scrollLeft,e.scrollTop]')==[0,0]
            if w<960:
                check('mobile')
                c('Avaa kortti · Salitreeni')
                assert f('Kortin nimi').input_value()=='Salitreeni'
                p.locator('.fx-top .pick-mode:not(.fx-mode)').click()
                p.locator('.pick-table').wait_for()
                assert 'Salitreeni' in p.locator('.pick-path').inner_text()
                for label in ('Rinta','Selkä','Olkapäät','Selkä'):
                    chip=button('Poimi '+label+' · Sarjat')
                    before=chip.get_attribute('aria-pressed')
                    chip.tap()
                    assert chip.get_attribute('aria-pressed')!=before
                y=pos.evaluate('e=>e.scrollTop')
                c('Korttiin →')
                assert f('Kortin nimi').input_value()=='Salitreeni'
                # Keeping input slot IDs stable leaves a gap for the removed H.
                assert f('Paino G').is_visible() and f('Paino I').is_visible() and not f('Paino H').count()
                check('picked')
                p.locator('.fx-top .pick-mode:not(.fx-mode)').click()
                p.wait_for_function('(y)=>Math.abs(document.querySelector(".table-window").scrollTop-y)<=1',arg=y)
                c('Korttiin →')
                c('Lista')
                pos.wait_for()
                c('Tänään')
                p.reload()
                c('Seurattavat')
                inputs=next(n for n in stored()['nodes'] if n['label']=='Salitreeni')['calc']['inputs']
                assert [i['source'] for i in inputs[-2:]]==['counter-gym0','counter-gym3']
                c('Kortit')
                p.locator('.library-tools').wait_for()
                print(w,'Puhelimen taulukko, poiminta ja paluu kortille OK')
                continue
            r=f('Tavoite · Rinta')
            s=f('Tavoite · Selkä')
            assert r.input_value()=='8'
            check('start')
            r.fill('11')
            r.press('Enter')
            assert s.evaluate('e=>document.activeElement===e')
            s.press('Tab')
            assert f('Päiviä · Selkä').evaluate('e=>document.activeElement===e')
            p.keyboard.press('Control+z')
            assert r.input_value()=='8'
            c('Tee uudelleen')
            assert r.input_value()=='11'
            days=f('Päiviä · Rinta')
            days.focus()
            days.press_sequentially('366')
            days.press('Enter')
            assert days.input_value()=='7'
            paste(r,'9\t7\n12\t366')
            assert r.input_value()=='11'
            assert '365' in p.locator('.grid-foot').inner_text()
            paste(r,'9\t10\n12\t14')
            assert s.input_value()=='12' and f('Päiviä · Rinta').input_value()=='10'
            c('Kumoa')
            assert r.input_value()=='11' and s.input_value()=='8'
            for name in ('Rinta','Selkä'):f('Valitse · '+name).check()
            p.locator('.batch-tools input').first.fill('10')
            p.locator('.batch-tools input').last.fill('14')
            check('bulk')
            c('Käytä valituille')
            assert s.input_value()=='10' and f('Päiviä · Rinta').input_value()=='14'
            assert not p.locator('.row-weight,.row-indent').count()
            c('Avaa kortti · Salitreeni')
            c('Lukitse paino A')
            f('Paino B').dblclick()
            f('Tarkka paino B').fill('32,7')
            f('Tarkka paino B').press('Enter')
            assert f('Paino A').is_disabled() and f('Paino A').get_attribute('aria-valuenow')=='20'
            assert f('Paino B').get_attribute('aria-valuenow')=='32.7'
            y=pos.evaluate('e=>{e.scrollTop=370;return e.scrollTop}')
            c('Kirjaus')
            assert pos.evaluate('e=>e.scrollTop')==y
            c('Numero · Rinta')
            c('Keskiarvo · Rinta')
            c('Ajastin · Selkä')
            assert button('Numero · Rinta').get_attribute('aria-pressed')=='true'
            check('input')
            c('Näkyvyys')
            for name in ('Rinta','Selkä'):f('Valitse · '+name).check()
            c('Käytä valituille')
            assert button('Päivän tavoitteet · Selkä').get_attribute('aria-pressed')=='true'
            c('Pisterengas · Rinta')
            check('visibility')
            c('Pisteytys')
            f('Hae rivejä').fill('selkä')
            assert p.locator('tbody tr').count()==1
            f('Nimi · Selkä').fill('Yläselkä')
            assert p.locator('tbody tr').count()==1
            c('Tyhjennä haku')
            f('Tavoite · Yläselkä').click()
            c('Kopioi rivi')
            copy=p.locator('tr[data-active=true] input[data-col=label]')
            assert copy.input_value()=='Yläselkä (kopio)'
            copy.fill('Alaselkä')
            c('Avaa kortti · Salitreeni')
            p.keyboard.press('p')
            assert button('Poimi Liikunta · Arvo').is_disabled()
            c('Poimi Alaselkä · Pisteet')
            assert f('Paino G').is_visible()
            assert f('Paino A').get_attribute('aria-valuenow')=='20'
            p.keyboard.press('Escape')
            assert 'counter-gym0' in stored()['home']
            c('Tänään')
            p.reload()
            c('Seurattavat')
            assert f('Päiviä · Alaselkä').input_value()=='14'
            data=stored()
            rows={v['label']:v for v in data['nodes']}
            assert rows['Rinta']['control']=='number' and rows['Rinta']['repeat']=='mean'
            assert rows['Yläselkä']['timer'] and rows['Yläselkä']['id'] in data['home']
            assert 'quick-counter-gym0' in data['ringOrder']
            assert rows['Yläselkä']['field']['key']!=rows['Alaselkä']['field']['key']
            assert abs(sum(i['weight'] for i in rows['Salitreeni']['calc']['inputs'])-100)<.001
            r.fill('24')
            c('Kortit')
            p.locator('.library-tools').wait_for()
            p.goto(url+'?nakyma=taulukko')
            assert r.input_value()=='24'
            r.press('Control+Enter')
            new=p.locator('tr[data-active=true] input[data-col=label]')
            new.fill('Uusi tavoite')
            c('Kortit')
            p.locator('.library-tools').wait_for()
            assert any(n['label']=='Uusi tavoite' for n in stored()['nodes'])
            c('Muokkaa taulukkona')
            c('Kortit')
            p.goto(url+'?nakyma=taulukko')
            c('Uusi lasku')
            p.locator('tr[data-active=true] input[data-col=label]').fill('Kokeilu')
            c('Poimi lähteitä P')
            button('Poimi Olkapäät · Sarjat').drag_to(p.locator('.drop-source'))
            assert f('Tieto A').input_value()=='counter-gym3'
            f('Jakso A').fill('7')
            f('Laskentatapa A').select_option('sum')
            c('Lähteen asetukset A')
            f('Yläraja A').fill('8')
            c('Lähteen asetukset A')
            c('Poimi Olkapäät · Pisteet')
            f('Jakso B').fill('30')
            f('Laskentatapa B').select_option('max')
            p.locator('.grid-filter').get_by_text('Uni',exact=True).click()
            assert f('Kortin nimi').input_value()=='Kokeilu'
            assert not p.get_by_role('button',name='Poimi Olkapäät · Pisteet').count()
            p.locator('.pick-chip').first.click()
            assert f('Paino C').is_visible()
            c('Poista lähde C')
            check('picking')
            p.keyboard.press('Escape')
            assert f('Nimi · Kokeilu').is_visible()
            box=f('Paino A').bounding_box()
            y=box['y']+box['height']/2
            p.mouse.move(box['x']+8,y);p.mouse.down()
            p.mouse.move(box['x']+box['width']*.75,y,steps=6);p.mouse.up()
            assert 73<float(f('Paino A').get_attribute('aria-valuenow'))<77
            c('Tunnisteet · Kokeilu')
            f('Luo tunniste').fill('Voima')
            f('Luo tunniste').press('Enter')
            f('Luo tunniste').fill('Aamupäivä')
            f('Luo tunniste').press('Enter')
            c('Valmis')
            tags=p.locator('.grid-filter')
            tags.get_by_text('Voima',exact=True).click()
            assert p.locator('tbody tr').count()==1
            tags.get_by_text('Uni',exact=True).click()
            assert p.locator('tbody tr').count()>1
            c('Vaadi kaikki tunnisteet')
            assert not p.locator('tbody tr').count()
            tags.get_by_text('Uni',exact=True).click()
            tags.get_by_text('Aamupäivä',exact=True).click()
            assert p.locator('tbody tr').count()==1
            separator=p.get_by_role('separator',name='Palstojen leveys')
            separator.press('ArrowRight')
            width=separator.get_attribute('aria-valuenow')
            c('Kortit')
            p.locator('.library-tools').wait_for()
            p.goto(url+'?nakyma=taulukko')
            assert separator.get_attribute('aria-valuenow')==width
            f('Nimi · Kokeilu').click()
            assert f('Jakso A').input_value()=='7' and f('Laskentatapa A').input_value()=='sum'
            assert f('Jakso B').input_value()=='30' and f('Laskentatapa B').input_value()=='max'
            assert f('Tieto B').input_value()=='score:counter-gym3'
            assert p.locator('.preview-result .plot').count()
            c('Kortit')
            assert 'nakyma=' not in p.url
            check('exit')
            print(w,'Taulukon muokkaus, painot, siirtymät, liittäminen, peruminen ja tallennus OK')
        finally:
            if errors:print(errors[:2])
            p.close()
    browser.close()
