"""Check the floating controls while switching modes, resizing and cancelling input."""
from view import attach, launch, sync_playwright

def check(browser, width, height):
    page = attach(browser, width, height, True)
    page.set_default_timeout(12000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    js = page.evaluate
    js('lab.prefs.volume = 0')
    mode = '#modes button'
    assert js("document.querySelectorAll('#scene .lens').length") == 3
    assert js("document.querySelector('#modes').classList.contains('solidLens') === !lab.stage.renderer")
    # Interrupt an in-flight slide before it completes. The final button,
    # timer state and position of the indicator must all agree.
    for i in (1, 2, 0, 1, 0, 2, 1):
        page.locator(mode).nth(i).evaluate("b => b.click()")
        page.wait_for_timeout(24)
        assert js("lab.timer.s.mode") == i
    page.wait_for_function('''()=>{const el=document.querySelector('.droplet i');return el.style.transform.includes('translateX(100%)')}''',timeout=2500)
    delta = js("""() => {
        const c = document.querySelector('#modes'), b = c.querySelector('.on')
        const indicator = c.querySelector('.droplet i').getBoundingClientRect()
        const target = b.getBoundingClientRect()
        return Math.max(Math.abs(indicator.left - target.left),Math.abs(indicator.right - target.right))
    }""")
    assert delta < 1.1, delta
    page.locator(mode).nth(2).focus()
    page.keyboard.press('Enter')
    assert js("lab.timer.s.mode === 2 && document.activeElement.matches('#modes .on')")
    page.locator(mode).first.tap()
    assert js('lab.timer.s.mode === 0')
    # Cancellation must not leave the last pressure glint on the glass.
    pos = page.locator('#modes').bounding_box()
    px, py = pos['x']+38, pos['y']+16
    for reason in ('pointercancel', 'blur', 'lostpointercapture'):
        page.mouse.move(px, py)
        page.wait_for_timeout(70)
        if js("!document.querySelector('#modes').classList.contains('stillLens')"):
            assert js("!!document.querySelector('#modes').style.getPropertyValue('--light-x')")
        js("""reason => {
            if (reason === 'blur') window.dispatchEvent(new Event(reason))
            else document.querySelector('#modes').dispatchEvent(new PointerEvent(reason, {isPrimary:true}))
        }""", reason)
        assert js("!document.querySelector('#modes').style.getPropertyValue('--light-x')")
        px += 2
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_selector('#modes.stillLens')
    assert js("getComputedStyle(document.querySelector('#modes'),'::after').transitionDuration === '0s'")
    page.emulate_media(reduced_motion='no-preference')
    page.click('#settings')
    page.select_option('#quality', '1')
    page.click('#close')
    assert js("document.querySelectorAll('.solidLens.stillLens').length") == 3
    page.click('#settings')
    page.select_option('#quality', '0')
    page.click('#close')
    page.click('#play')
    page.click('#skyOpen')
    page.click('[data-view="camp"]')
    page.click('#skyDone')
    page.click('#toyTab')
    page.click('#openDesk')
    page.wait_for_selector('#quickOps.lens')
    page.locator('#miniPlay').tap()
    assert js("!lab.timer.running")
    page.locator('#miniPlay').tap()
    page.click('#wScan')
    page.wait_for_selector('#quickOps', state='hidden')
    assert js("lab.timer.running")
    page.click('#toClock')
    assert js("lab.timer.running && document.querySelector('#modes').offsetWidth")
    print(width, height, 'indicator error in CSS px', round(delta, 4), 'clock running, errors', errors)
    assert not errors
    page.close()

if __name__ == '__main__':
    with sync_playwright() as session:
        browser = launch(session)
        for size in [(1360,850), (393,852), (320,668)]:
            check(browser, *size)
        browser.close()
