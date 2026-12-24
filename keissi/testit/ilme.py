"""Card styling, arrow ownership, live charts and small touch layouts."""
from taulukot import setup

seed = """async()=>{
 let m=M();
 let a=insertBox(m,{...box('Työmäärä',2,'fig'),x:0,y:500,widgets:[]});
 for(let i=0;i<3;i++)a.widgets.push({id:'s'+i,kind:'range',ref:'main:sarake'+i,low:0,high:100,step:1,label:['Kehystys','Kutsut','Ripustus'][i],
        local:{id:'sarake'+i,name:'Luku '+i,type:'number',value:[65,87,39][i]}});
 a.widgets[0].local.log=[{at:'2026-02-01T10:00:00Z',value:64},{at:'2026-02-02T10:00:00Z',value:65}];
 a.widgets.push({id:'chart',kind:'bars',data:[{name:'Ma',value:-15},{name:'Ti',value:23},{name:'Ke',value:0},{name:'To',value:31},{name:'Pe',value:45}],label:'Kävijät'});
 setWidgetTone(a.widgets[3],8);
 a.parts=a.widgets.map(w=>'w:'+w.id);
 let item=()=>nvRef(m,placeBy('fig',m)),items=[
  {...item(),label:'Työmäärä'},
  {...item(),label:'Avajaisviikko',part:'w:chart',plot:'line',dataKey:'series:w:chart',plotOnly:true,shade:5,look:'border',half:true},
  {...item(),label:'Viikko',part:'w:chart',plot:'bars',dataKey:'series:w:chart',plotOnly:true,shade:7,half:true},
  {...item(),label:'Tavoite',plot:'pie',dataKey:'progress:w:s0',plotOnly:true,shade:9,half:true},
  {...item(),label:'Luvut',plot:'values',dataKey:'numbers:',plotOnly:true,shade:6,half:true},
  {...item(),label:'Jakauma',plot:'rows',dataKey:'numbers:',plotOnly:true,shade:2,look:'compact'},
  {...item(),plot:'line',dataKey:'history:w:s0',plotOnly:true},
  {...nvRef(m,placeBy('phase',m)),plot:'donut',dataKey:'tasks',plotOnly:true}
 ];
 db.views=[{id:'one',name:'Talvinäyttely',pin:true,items}];
 dirty=true;draw(true);persist();await localQueue;nvUse('one')
}"""

def appearance_test(browser,w,h,app):
    p,errors=setup(browser,w,h,app)
    p.set_default_timeout(6500)
    ev=p.evaluate
    def tap(selector):
        item=p.locator(selector).first
        if w<=820:
            item.tap()
        else:
            item.click()
    def fits():
        return ev("""()=>['#nvScroll','#nvPage','.nvPlot','.nvHead','.nvLook','.nvRange','.nvEditRow','.nvCard'].every(
            sel=>[...document.querySelectorAll(sel)].every(e=>e.scrollWidth<=e.clientWidth+2))""")
    ev("""()=>{let m=M();m.frames=[];m.edges=[arrow('phase','other'),arrow('other','phase','Palaa')];draw(true)}""")
    if p.is_visible('#dockMore'):
        tap('#dockMore')
        assert p.is_visible('#dockExtra') and p.is_visible('#fxOpen')
        p.keyboard.press('Escape')
        assert not p.is_visible('#dockExtra')
    else:
        assert p.is_visible('#fxOpen')
    assert ev('tones.length===10&&pal().length===10')
    ev("details('other')")
    tap('#kTone')
    assert p.locator('#kTones button').count()==10
    tap('#sw8')
    tap('#close')
    assert ev("by('other').tone===8")
    if w>=1000:
        p.keyboard.down('Shift')
        assert p.locator('[data-wire]').count()==2
        for i in [0,1]:
            tool=p.locator('[data-wire]').nth(i)
            tool.locator('[data-act=reverse]').hover()
            assert tool.evaluate("""a=>a.classList.contains('litWire')&&
              document.querySelectorAll('.litWire[data-node]').length===2&&
              document.querySelector('.litWire[data-edge]').dataset.edge===a.dataset.wire&&
              !$('wireName').hidden&&$('wireName').textContent.includes('Tarkistus')""")
        p.keyboard.up('Shift')
        assert not p.is_visible('#wireName') and not p.locator('.litWire').count()
        p.locator('[data-node=phase]').hover()
        p.keyboard.down('s')
        assert p.locator('#hueTray [data-hue]').count()==10
        tap('[data-hue="9"]')
        p.keyboard.up('s')
        assert ev("by('phase').tone===9") and not p.is_visible('#hueTray')
        tap('#undo')
        assert ev("by('phase').tone===0")
        p.keyboard.down('Meta')
        p.keyboard.down('s')
        assert not p.is_visible('#hueTray')
        p.keyboard.up('s')
        p.keyboard.up('Meta')
        ev("""()=>{
            let m=mapOf('Kartta','plain');db.maps.push(m);
            for(let i=0;i<3;i++)insertBox(m,{...box('Piste '+i,i,'item'+i),x:i*410,y:0});
            m.edges=[arrow('item0','item1'),arrow('item1','item2')];go('plain');draw(true)
        }""")
        for i in [0,1]:
            p.keyboard.down('Shift')
            assert ev("!!quickLayers&&board.classList.contains('quickOnly')&&!$('toolLayer').hidden")
            cmd=p.locator('[data-wire] [data-act=dash]').nth(i)
            cmd.hover()
            assert p.is_visible('#wireName')
            if i:
                cmd.click()
            else:
                ev("zoom(z*.95)")
            p.keyboard.up('Shift')
            assert ev("!quickLayers&&!board.classList.contains('quickOnly')&&!board.querySelector('[data-wire]')&&$('wireName').hidden")
        assert ev("M().edges[1].dash&&!M().edges[0].dash")
        ev("go('main')")
    ev(seed)
    assert fits()
    assert ev("""()=>{
        let first=nvFind('one'),f=first.items[0];
        let second={id:'extra',name:'Toinen',pin:true,items:[{...f,id:'single'}]};
        db.views.push(second);nvShow(0);
        let same=document.querySelectorAll('.nvCard')[1];
        nvUse('extra');
        let input=document.querySelector('.nvRange input');
        input.value='43';nvWriteInput(input,true);nvUse('one');
        let updated=same.isConnected&&document.querySelector('.nvRange input').value==='43';
        input=document.querySelector('.nvRange input');input.value='65';nvWriteInput(input,true);
        db.views.pop();nvShow(0);return updated
    }""")
    assert p.locator('.nvCard .nvPlot').count()==7
    assert p.locator('[data-plot-kind=bars] rect').count()==5
    assert p.locator('[data-plot-kind=line] circle').count()==7
    assert p.locator('[data-plot-kind=pie] path').count()==2
    assert ev("document.querySelector('.nvPlot[data-plot-kind=donut]').textContent.includes('Valmiina')")
    # An unrelated update keeps the range under the user's finger mounted.
    assert ev("""()=>{
        let input=document.querySelector('.nvRange input'),details=document.querySelector('.nvAll');
        let second=nvFind('one').items[2],previous=second.label;
        details.open=true;second.label='Viikko 2';nvShow();
        let same=input.isConnected&&details.isConnected&&details.open&&
            document.querySelectorAll('.nvHead')[2].textContent.includes('Viikko 2');
        second.label=previous;nvShow();return same
    }""")
    tap('[data-nva=menu]')
    assert ev("!!document.querySelector('.nvAll[open]')")
    p.keyboard.press('Escape')
    assert not p.is_visible('[data-nva=customize]') and p.is_visible('.nvRange')
    tap('[data-nva=menu]')
    tap('[data-nva=customize]')
    assert p.locator('.nvLook .swatch').count()==10 and fits()
    p.fill('#nvName','Työt')
    p.keyboard.press('s')
    assert p.input_value('#nvName')=='Työts' and not p.is_visible('#hueTray')
    tap('[data-shade="6"]')
    tap('button[data-look=compact]')
    tap('button[data-controls=fine]')
    tap('button[data-controls=bold]')
    p.select_option('[data-nvdata]','numbers:')
    p.select_option('[data-nvplot]','donut')
    assert p.locator('.nvSample .nvWheel b').text_content()=='191' and fits()
    tap('[data-nvonly]')
    tap('#nvDock [data-nva=preview]')
    assert not p.is_visible('.nvRange') and p.locator('.nvCard').first.get_attribute('data-look')=='compact'
    tap('[data-nva=resume]')
    tap('[data-nvonly]')
    tap('#nvDock [data-nva=save]')
    assert p.is_visible('.nvRange') and fits()
    slider=p.locator('.nvRange input').first
    assert slider.evaluate("el=>getComputedStyle(el).getPropertyValue('--bar-height')==='15px'")
    slider.evaluate("el=>el.scrollIntoView({block:'center'})")
    y=ev("$('nvScroll').scrollTop")
    slider.press('ArrowRight')
    assert ev("""()=>by('fig').tone===2&&by('fig').widgets[0].local.value===66&&
        document.querySelector('.nvWheel b').textContent==='192'&&
        document.querySelector('.nvRange input').style.getPropertyValue('--level')==='66%'""")
    assert abs(ev("$('nvScroll').scrollTop")-y)<2
    r=p.locator('.nvRange').first.bounding_box()
    x,y=r['x']+r['width']*.75,r['y']+r['height']/2
    if w<=820:
        p.touchscreen.tap(x,y)
    else:
        p.mouse.move(x-40,y)
        p.mouse.down()
        p.mouse.move(x,y,steps=4)
        p.mouse.up()
    current=int(slider.input_value())
    assert 74<=current<=80,current
    if w<400:
        p.set_viewport_size(dict(width=h,height=w))
        assert fits() and slider.input_value()==str(current)
        p.set_viewport_size(dict(width=w,height=h))
    assert str(126+current)==p.locator('.nvWheel b').first.text_content()
    assert str(current)==p.locator('[data-plot-kind=values] .nvLegend b').first.text_content()
    ev('localQueue')
    p.reload()
    ev('keissiReady')
    assert ev("""()=>{if(corrupt||by('fig').widgets[3].swatch!==8||by('fig').widgets[3].tone!=null)return false;nvUse('one');
        let a=nvFind('one').items[0];return a.look==='compact'&&a.shade===6&&a.controls==='bold'&&
        a.dataKey==='numbers:'&&a.plot==='donut'&&!a.plotOnly}""")
    assert str(current)==p.locator('.nvRange input').first.input_value()
    assert fits()
    tap('#nvDock [data-nva=home]')
    assert p.locator('.nvBadge i').count()==4
    tap('.nvName')
    tap('[data-nva=edit]')
    grip=p.locator('.nvGrip').first
    grip.evaluate("el=>el.scrollIntoView({block:'center'})")
    rect=grip.bounding_box()
    p.mouse.move(rect['x']+8,rect['y']+12)
    p.mouse.down()
    p.mouse.move(rect['x']+8,rect['y']+95,steps=3)
    assert ev('!!nvGrip')
    ev("window.dispatchEvent(new Event('blur'))")
    p.mouse.up()
    assert ev("!nvGrip&&!document.querySelector('.nvBefore,.nvAfter')&&nv.draft.items[0].label==='Työmäärä'")
    if w>1000:
        grip.drag_to(p.locator('.nvEditRow').nth(1),target_position={'x':18,'y':100})
        assert ev("nv.draft.items[0].label==='Avajaisviikko'")
        tap('[data-nvr="1"] [data-nva=up]')
    tap('[data-nva=design]')
    tap('[data-nva=originColor]')
    p.select_option('[data-nvplot]','none')
    tap('#nvDock [data-nva=cancel]')
    assert ev("nvFind('one').items[0].shade===6&&nvFind('one').items[0].plot==='donut'")
    assert ev("""()=>{
        let plot=(plot,values)=>nvGraphic({plot},{label:'Luvut',points:values.map((v,i)=>({label:'L'+i,v}))},8);
        let big=Array.from({length:190},(_,i)=>i);
        return plot('donut',[0,0]).includes('nvEmpty')&&plot('pie',[-1,4]).includes('nvEmpty')&&
          plot('pie',big).includes('Muut')&&plot('line',big).includes('160')&&
          !plot('bars',[-5,0,3,null]).includes('NaN')&&plot('pie',[1,0]).includes('<circle')
    }""")
    assert not errors,errors
    p.close()
