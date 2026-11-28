# Staff PIN flow on a fresh registry: sign up an owner, add a cashier, sign in, change PIN. Port 4600.
import re
from playwright.sync_api import sync_playwright, expect
BASE = "http://127.0.0.1:4600"
def ok(m): print("PASS", m, flush=True)
def new_ctx(b):
    return b.new_context(viewport={"width": 1280, "height": 800})
def sign_up(b, shop, full, u, pin):
    c = new_ctx(b); p = c.new_page()
    p.goto(BASE + "/signup", wait_until="domcontentloaded")
    expect(p.get_by_role("heading", name="Open a shop")).to_be_visible(timeout=15000)
    p.get_by_label("Shop name").fill(shop); p.get_by_label("Full name").fill(full)
    p.get_by_label("Username", exact=True).fill(u); p.get_by_label("PIN", exact=True).fill(pin); p.get_by_label("Confirm PIN").fill(pin)
    p.get_by_role("button", name=re.compile("Create shop")).click()
    return c, p
def login(b, u, pin):
    c = new_ctx(b); p = c.new_page()
    p.goto(BASE + "/login", wait_until="domcontentloaded")
    expect(p.get_by_role("heading", name="Sign in")).to_be_visible(timeout=15000)
    p.get_by_label("Username", exact=True).fill(u); p.get_by_label("PIN", exact=True).fill(pin)
    p.get_by_role("button", name=re.compile("Open")).click()
    return c, p
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome", args=["--no-sandbox"])
    oc, op = sign_up(b, "Staff Test Shop", "Test Owner", "staffowner", "1234")
    op.wait_for_url(re.compile(r".*/sales"), timeout=20000); ok("owner signed up with a shop")
    op.goto(BASE + "/staff", wait_until="domcontentloaded"); op.wait_for_timeout(1500)
    op.get_by_label("Full name").fill("Cash One")
    op.get_by_label("Username", exact=True).fill("cash1")
    op.get_by_label("PIN", exact=True).fill("5678")
    op.get_by_role("button", name=re.compile("Create account")).click()
    expect(op.get_by_text("Cash One").first).to_be_visible(timeout=10000); ok("cashier created with PIN, no password")
    op.screenshot(path="/home/user/work/FreetownPOS-4271-main/docs/qa/screens/staff.png")
    oc.close()
    cc, cp = login(b, "cash1", "5678")
    cp.wait_for_url(lambda u: "/login" not in u, timeout=15000); ok("new cashier signs in with PIN")
    cc.close()
    oc, op = login(b, "staffowner", "1234")
    op.wait_for_url(re.compile(r".*/sales"), timeout=15000)
    op.goto(BASE + "/staff", wait_until="domcontentloaded"); op.wait_for_timeout(1500)
    op.get_by_role("button", name="Edit Cash One").click()
    op.get_by_label("New PIN").fill("4321")
    op.get_by_role("button", name=re.compile("Save staff changes")).click()
    op.wait_for_timeout(1500); ok("admin changed cashier PIN")
    oc.close()
    bad, bp = login(b, "cash1", "5678")
    expect(bp.get_by_text("Wrong username or PIN")).to_be_visible(timeout=10000); ok("old PIN refused after change")
    bad.close()
    good, gp = login(b, "cash1", "4321")
    gp.wait_for_url(lambda u: "/login" not in u, timeout=15000); ok("new PIN accepted")
    b.close()
print("DONE")
