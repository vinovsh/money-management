"""Fresh-install launch smoke check; no user financial records are present."""
import subprocess
import time
import os
import re
import xml.etree.ElementTree as ET
import sys
from pathlib import Path

def adb(*args):
    return subprocess.check_output(['adb', *args], text=True, timeout=60)

adb('install', '-r', os.environ.get('SOURCE_APK', 'android/app/build/outputs/apk/release/app-release.apk'))
adb('logcat', '-c')
adb('shell', 'am', 'start', '-W', '-n', 'com.walletway.expensetracker/.MainActivity')
Path('dist').mkdir(exist_ok=True)

def capture_failure(kind, value, traceback):
    try:
        adb('shell', 'uiautomator', 'dump', '/sdcard/walletway.xml')
        xml = adb('shell', 'cat', '/sdcard/walletway.xml')
        logs = adb('logcat', '-d')
        Path('dist/flow-failure.xml').write_text(xml)
        Path('dist/flow-failure.log').write_text(logs)
        print('FAILURE UI:', xml, flush=True)
        print('FAILURE LOG:', '\n'.join(line for line in logs.splitlines() if any(word in line for word in ['ReactNative', 'FATAL', 'SQLite', 'Exception', 'moneywise'])), flush=True)
        with Path('dist/flow-failure.png').open('wb') as image:
            subprocess.run(['adb', 'exec-out', 'screencap', '-p'], stdout=image, check=True, timeout=30)
    finally:
        sys.__excepthook__(kind, value, traceback)

sys.excepthook = capture_failure
for attempt in range(20):
    time.sleep(3)
    try:
        adb('shell', 'uiautomator', 'dump', '/sdcard/walletway.xml')
        xml = adb('shell', 'cat', '/sdcard/walletway.xml')
        # Android shows a one-time system tip when immersive navigation is first used.
        immersive_ok = next((node for node in ET.fromstring(xml).iter('node')
                             if node.get('resource-id') == 'android:id/ok'), None)
        if 'android:id/immersive_cling_title' in xml and immersive_ok is not None:
            x1, y1, x2, y2 = map(int, re.findall(r'\d+', immersive_ok.attrib['bounds']))
            adb('shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2))
            continue
        if 'Meet Walletway' in xml:
            Path('dist/launch-smoke.xml').write_text(xml)
            break
    except (subprocess.CalledProcessError, ET.ParseError):
        pass
else:
    logs = adb('logcat', '-d')
    Path('dist/startup-failure.log').write_text(logs)
    Path('dist/startup-failure.xml').write_text(locals().get('xml', 'no XML'))
    print('STARTUP UI:', locals().get('xml', 'no XML'), flush=True)
    print('STARTUP LOG:', '\n'.join(line for line in logs.splitlines() if any(word in line for word in ['ReactNative', 'FATAL', 'moneywise', 'SQLite', 'Exception'])), flush=True)
    with Path('dist/startup-failure.png').open('wb') as image:
        subprocess.run(['adb', 'exec-out', 'screencap', '-p'], stdout=image, check=True, timeout=30)
    raise RuntimeError('Walletway onboarding did not appear on the Android emulator.')
logs = adb('logcat', '-d')
Path('dist/launch-smoke.log').write_text(logs)
if 'FATAL EXCEPTION' in logs or 'com.facebook.react.common.JavascriptException' in logs:
    raise RuntimeError('The emulator reported a launch crash.')
with Path('dist/launch-smoke.png').open('wb') as image:
    subprocess.run(['adb', 'exec-out', 'screencap', '-p'], stdout=image, check=True, timeout=30)
print('Android fresh-install onboarding smoke check passed.')

# Verify the reported initial modal scroll before changing any transaction field.
def nodes():
    adb('shell', 'uiautomator', 'dump', '/sdcard/walletway.xml')
    return list(ET.fromstring(adb('shell', 'cat', '/sdcard/walletway.xml')).iter('node'))

def tap(node):
    x1, y1, x2, y2 = map(int, re.findall(r'\d+', node.attrib['bounds']))
    adb('shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2))

def find(text):
    height = int(re.findall(r'(\d+)x(\d+)', adb('shell', 'wm', 'size'))[-1][1])
    candidates = [n for n in nodes() if n.attrib.get('text') == text or n.attrib.get('content-desc') == text]
    candidates.sort(key=lambda n: n.attrib.get('clickable') != 'true')
    for node in candidates:
        x1, y1, x2, y2 = map(int, re.findall(r'\d+', node.attrib['bounds']))
        if y2 > y1 + 4 and y1 > 55 and y2 < height - (5 if text in ('More','Calendar','Statistics','Home') else 45):
            return node
    return None

def scroll_to(text, upwards=True):
    size = re.findall(r'(\d+)x(\d+)', adb('shell', 'wm', 'size'))[-1]
    width, height = map(int, size)
    for attempt in range(12):
        node = find(text)
        if node is not None:
            return node
        start, end = (int(height * .75), int(height * .3)) if upwards else (int(height * .3), int(height * .75))
        adb('shell', 'input', 'swipe', str(width // 2), str(start), str(width // 2), str(end), '450')
        time.sleep(.5)
    raise RuntimeError('Could not scroll to ' + text)

tap(scroll_to('Choose your currency, Indian Rupee, INR'))
tap(scroll_to('Search currencies'))
adb('shell', 'input', 'text', 'JPY')
scroll_to('Japanese Yen, JPY')
adb('shell', 'input', 'keyevent', '4')
search = scroll_to('JPY')
tap(search)
adb('shell', 'input', 'keyevent', '123')
for _ in range(3):
    adb('shell', 'input', 'keyevent', '67')
adb('shell', 'input', 'text', 'Dollar')
adb('shell', 'input', 'keyevent', '4')
tap(scroll_to('Canadian Dollar, CAD'))
scroll_to('Choose your currency, Canadian Dollar, CAD')
tap(scroll_to('Let’s get started'))
time.sleep(3)
tap(scroll_to('Add a transaction'))
time.sleep(2)
scroll_to('Save expense')
print('Initial Add Transaction modal scroll reaches Save before editing a field.')
for key in ['1', '2', '.', '5', '0']:
    tap(scroll_to(key, upwards=False))
tap(scroll_to('Save expense'))
time.sleep(3)
if not any(n.attrib.get('text') == 'Walletway' for n in nodes()):
    raise RuntimeError('Saving a transaction did not return to Home.')
if any(n.attrib.get('text') == 'Today’s spending' for n in nodes()):
    raise RuntimeError('The retired spending card is still visible on Home.')
logs = adb('logcat', '-d')
Path('dist/launch-smoke.log').write_text(logs)
if 'FATAL EXCEPTION' in logs or 'com.facebook.react.common.JavascriptException' in logs:
    raise RuntimeError('The emulator reported a transaction-flow crash.')
with Path('dist/transaction-smoke.png').open('wb') as image:
    subprocess.run(['adb', 'exec-out', 'screencap', '-p'], stdout=image, check=True, timeout=30)
print('Android onboarding, initial modal scroll and transaction save passed.')

# A known expense creates a full pie. Tap the slice before switching to empty income.
def by_test_id(test_id):
    return next((node for node in nodes() if node.get('resource-id') == test_id), None)

tap(scroll_to('Statistics'))
pie = by_test_id('statistics-pie')
if pie is None:
    raise RuntimeError('The saved expense did not create a Statistics pie.')
tap(pie)
details = by_test_id('statistics-pie-details')
if details is None or not any('12.50' in node.get('text', '') for node in details.iter('node')):
    raise RuntimeError('Tapping the expense slice did not show the amount.')
with Path('dist/statistics-pie-smoke.png').open('wb') as image:
    subprocess.run(['adb', 'exec-out', 'screencap', '-p'], stdout=image, check=True, timeout=30)
x1, y1, x2, y2 = map(int, re.findall(r'\d+', pie.attrib['bounds']))
adb('shell', 'input', 'tap', str((x1 + x2) // 2), str(y1 + (y2 - y1) // 10))
if by_test_id('statistics-pie-details') is not None:
    raise RuntimeError('Tapping outside the pie did not dismiss the details.')
income_tab = by_test_id('statistics-income-tab')
if income_tab is None:
    raise RuntimeError('The Income tab is missing.')
tap(income_tab)
scroll_to('No matching transactions')
if by_test_id('statistics-pie-details') is not None:
    raise RuntimeError('The Income tab still shows the selected expense.')
tap(by_test_id('statistics-expense-tab'))
if by_test_id('statistics-pie') is None:
    raise RuntimeError('The Expenses tab did not restore the expense pie.')
print('Statistics pie slice details and separate Income and Expenses tabs passed.')

# Check the Home spending card and its report shortcuts.
tap(scroll_to('Home'))
tap(scroll_to('See all, Top spending categories'))
scroll_to('This month')
tap(scroll_to('Today'))
scroll_to('Food & groceries')
tap(scroll_to('This year', upwards=False))
tap(scroll_to('Custom', upwards=False))
scroll_to('From date')
tap(scroll_to('More'))
tap(scroll_to('Top spending categories'))
scroll_to('This month')
print('Top spending report opened from Home and More with date filters.')

# Verify the calendar views and shared selection.
tap(scroll_to('Calendar'))
tap(scroll_to('Show daily view'))
scroll_to('Next day')
tap(scroll_to('Show monthly view'))
scroll_to('Days in this month')
tap(scroll_to('Show yearly view'))
scroll_to('Monthly breakdown')
tap(scroll_to('Show calendar view'))
scroll_to('Next month')

# Check the app guide.
tap(scroll_to('More'))
tap(scroll_to('Guide'))
if not any(n.attrib.get('text') == 'Your Walletway guide' for n in nodes()):
    raise RuntimeError('Guide did not open from More.')
tap(scroll_to('Back up and recover'))
scroll_to('The Transactions sheet is for reading. Keep the Walletway Backup sheet unchanged so the workbook remains usable for restore. The workbook contains financial data and has no password protection.')
with Path('dist/guide-smoke.png').open('wb') as image:
    subprocess.run(['adb', 'exec-out', 'screencap', '-p'], stdout=image, check=True, timeout=30)
logs = adb('logcat', '-d')
Path('dist/launch-smoke.log').write_text(logs)
if 'FATAL EXCEPTION' in logs or 'com.facebook.react.common.JavascriptException' in logs:
    raise RuntimeError('The emulator reported a guide-flow crash.')
print('Guide navigation and expanded Excel recovery steps passed.')

# Both entry points expose the Excel file actions.
adb('shell', 'input', 'keyevent', '4')
tap(scroll_to('Settings'))
scroll_to('Conversion estimate')
scroll_to('From currency, Canadian Dollar, CAD')
tap(scroll_to('Swap currencies'))
time.sleep(1)
# The source can be clipped if reaching Swap scrolled the Settings page.
# Checking the target confirms that the source moved to the other selector.
scroll_to('Target currency, Canadian Dollar, CAD')
tap(scroll_to('Rate source'))
scroll_to('About the rate source')
adb('shell', 'input', 'keyevent', '4')
print('Compact converter swaps currencies and opens the rate source details.')

scroll_to('Export Excel backup')
scroll_to('Import Excel backup')
adb('shell', 'pm', 'grant', 'com.walletway.expensetracker', 'android.permission.POST_NOTIFICATIONS')
for label in ('Evening expense reminder', 'Budget threshold alerts'):
    for expected in ('true', 'false'):
        switch = scroll_to(label)
        if switch.get('checkable') != 'true':
            raise RuntimeError(f'{label} switch is not accessible')
        tap(switch)
        for _ in range(4):
            updated = find(label)
            if updated is not None and updated.get('checked') == expected:
                break
        else:
            raise RuntimeError(f'{label} switch did not change to {expected}')
print('Both reminder switches can be enabled and disabled.')
adb('shell', 'input', 'keyevent', '4')
tap(scroll_to('Backup & restore'))
scroll_to('Export Excel backup')
scroll_to('Import Excel backup')
with Path('dist/excel-backup-smoke.png').open('wb') as image:
    subprocess.run(['adb', 'exec-out', 'screencap', '-p'], stdout=image, check=True, timeout=30)
print('Excel backup and import are available in Settings and More.')

# Changing language updates the current screen and survives an app restart.
adb('shell', 'input', 'keyevent', '4')
tap(scroll_to('Settings'))
scroll_to('App language')
tap(scroll_to('Español'))
scroll_to('Idioma de la aplicación', upwards=False)
tap(scroll_to('हिन्दी'))
scroll_to('ऐप की भाषा', upwards=False)
tap(scroll_to('தமிழ்'))
scroll_to('செயலியின் மொழி', upwards=False)
adb('shell', 'am', 'force-stop', 'com.walletway.expensetracker')
adb('shell', 'am', 'start', '-W', '-n', 'com.walletway.expensetracker/.MainActivity')
for _ in range(10):
    if any(n.attrib.get('content-desc') == 'முகப்பு' for n in nodes()):
        break
    time.sleep(1)
else:
    raise RuntimeError('The selected app language did not persist after restart.')
print('Tamil language switching and restart persistence passed.')
