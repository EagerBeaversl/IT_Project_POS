# Multi-shop sign-up and sign-in QA. Run against a fresh registry (REGISTRY_URL) on port 4600.
import re, sys
from playwright.sync_api import sync_playwright, expect
BASE = "http://127.0.0.1:4600"
SHOTS = "/home/user/work/FreetownPOS-4271-main/docs/qa/screens"
out = []
def ok(msg): out.append("PASS " + msg); print("PASS", msg, flush=True)

def sign_up(page, shop, full, user, pin, password=None):
    page.goto(BASE + "/signup", wait_until="domcontentloaded")
    page.get_by_label("Shop name").fill(shop)
    page.get_by_label("Full name").fill(full)
    page.get_by_label("Username", exact=True).fill(user)
    page.get_by_label("PIN", exact=True).fill(pin)
    page.get_by_label("Confirm PIN").fill(pin)
    if password:
        page.get_by_label("Password").fill(password)
    page.get_by_role("button", name=re.compile("Create shop")).click()

def sign_in_pin(page, user, pin):
    page.goto(BASE + "/login", wait_until="domcontentloaded")
    expect(page.get_by_role("heading", name="Sign in")).to_be_visible(timeout=15000)
    page.get_by_label("Username", exact=True).fill(user)
    page.get_by_label("PIN", exact=True).fill(pin)
    page.get_by_role("button", name=re.compile("Open")).click()

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--no-sandbox"])
    contexts = []
    def new_page():
        # Each step uses its own page and no earlier page is used again, so close the old ones.
        while contexts:
            contexts.pop().close()
        ctx = b.new_context(viewport={"width": 1280, "height": 800})
        contexts.append(ctx)
        return ctx.new_page()

    # Sign-in page: no setup screen, link to sign-up
    login = new_page()
    login.goto(BASE + "/login", wait_until="domcontentloaded")
    expect(login.get_by_role("heading", name="Sign in")).to_be_visible(timeout=15000)
    expect(login.get_by_role("heading", name="Set up")).to_have_count(0)
    expect(login.get_by_role("link", name="Create a shop account")).to_be_visible()
    login.screenshot(path=SHOTS + "/login.png")
    ok("sign-in page shows with a link to create a shop, no setup screen")

    # Sign-up validation
    su = new_page()
    su.goto(BASE + "/signup", wait_until="domcontentloaded")
    expect(su.get_by_role("heading", name="Open a shop")).to_be_visible(timeout=15000)
    su.screenshot(path=SHOTS + "/signup.png")
    su.get_by_label("Shop name").fill("Kroo Bay Provisions")
    su.get_by_label("Full name").fill("Mariama Kamara")
    su.get_by_label("Username", exact=True).fill("qa_mariama")
    su.get_by_label("PIN", exact=True).fill("4821")
    su.get_by_label("Confirm PIN").fill("9999")
    expect(su.get_by_role("button", name=re.compile("Create shop"))).to_be_disabled()
    expect(su.get_by_text("The PINs do not match.")).to_be_visible()
    ok("mismatched PIN blocks sign-up")
    su.get_by_label("Confirm PIN").fill("4821")
    su.get_by_label("Password").fill("abc")
    expect(su.get_by_text("The password must be at least 6 characters.")).to_be_visible()
    expect(su.get_by_role("button", name=re.compile("Create shop"))).to_be_disabled()
    ok("a password under 6 characters blocks sign-up")
    su.get_by_label("Password").fill("")

    # Shop A: sign up with PIN only
    sign_up(su, "Kroo Bay Provisions", "Mariama Kamara", "qa_mariama", "4821")
    su.wait_for_url(re.compile(r".*/sales"), timeout=20000)
    ok("shop A created by sign-up, owner redirected to /sales")

    # Same username in shop B is refused (usernames are global)
    dup = new_page()
    sign_up(dup, "Other Shop", "Someone Else", "qa_mariama", "1111")
    expect(dup.get_by_text("Username already exists")).to_be_visible(timeout=10000)
    ok("duplicate username in another shop is refused")

    # Shop B: sign up with an optional password
    sign_up(dup, "Wellington Mart", "Ibrahim Sesay", "qa_ibrahim", "1357", password="secret123")
    dup.wait_for_url(re.compile(r".*/sales"), timeout=20000)
    ok("shop B created with a password set")

    # PIN sign-in to shop A
    a = new_page()
    sign_in_pin(a, "qa_mariama", "4821")
    a.wait_for_url(re.compile(r".*/sales"), timeout=15000)
    ok("shop A owner signs in with PIN")

    # Shop A cannot see shop B's staff; shop B cannot see shop A's
    a.goto(BASE + "/staff", wait_until="domcontentloaded")
    expect(a.get_by_text("Mariama Kamara").first).to_be_visible(timeout=15000)
    expect(a.get_by_text("Ibrahim Sesay")).to_have_count(0)
    ok("shop A staff list does not include shop B staff")
    a.screenshot(path=SHOTS + "/staff-shop-a.png")

    # Password sign-in to shop B
    bpg = new_page()
    bpg.goto(BASE + "/login", wait_until="domcontentloaded")
    expect(bpg.get_by_role("heading", name="Sign in")).to_be_visible(timeout=15000)
    bpg.get_by_text("Use password instead").click()
    bpg.get_by_label("Username", exact=True).fill("qa_ibrahim")
    bpg.get_by_label("Password").fill("secret123")
    bpg.get_by_role("button", name=re.compile("Open")).click()
    bpg.wait_for_url(re.compile(r".*/sales"), timeout=15000)
    ok("optional password signs in to shop B")
    bpg.goto(BASE + "/staff", wait_until="domcontentloaded")
    expect(bpg.get_by_text("Ibrahim Sesay").first).to_be_visible(timeout=15000)
    expect(bpg.get_by_text("Mariama Kamara")).to_have_count(0)
    ok("shop B staff list does not include shop A staff")

    # Shop A owner has no password: password sign-in refused
    nopw = new_page()
    nopw.goto(BASE + "/login", wait_until="domcontentloaded")
    nopw.get_by_text("Use password instead").click()
    nopw.get_by_label("Username", exact=True).fill("qa_mariama")
    nopw.get_by_label("Password").fill("secret123")
    nopw.get_by_role("button", name=re.compile("Open")).click()
    expect(nopw.get_by_text("Wrong username or PIN")).to_be_visible(timeout=10000)
    ok("account without a password is refused password sign-in")

    # Lockout after 5 wrong PINs
    r = new_page()
    r.goto(BASE + "/login", wait_until="domcontentloaded")
    expect(r.get_by_role("heading", name="Sign in")).to_be_visible(timeout=15000)
    r.get_by_label("Username", exact=True).fill("qa_mariama")
    for _ in range(5):
        r.get_by_label("PIN", exact=True).fill("0000")
        r.get_by_role("button", name=re.compile("Open")).click()
        r.wait_for_timeout(600)
    r.get_by_label("PIN", exact=True).fill("4821")
    r.get_by_role("button", name=re.compile("Open")).click()
    expect(r.get_by_text(re.compile("Too many wrong attempts|Wait 15"))).to_be_visible(timeout=10000)
    ok("5 wrong PINs lock the account; correct PIN refused while locked")
    r.screenshot(path=SHOTS + "/lockout.png")
    b.close()
print("ALL PASS", len(out))
