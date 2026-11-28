import { Route, Switch, Redirect } from "wouter";
import { Provider } from "./components/provider";
import { useMe } from "./queries/auth";
import { AppShell } from "./components/layout";
import HomePage from "./pages/home";
import LoginPage from "./pages/login";
import SignUpPage from "./pages/signup";
import SalesPage from "./pages/sales";
import ProductsPage from "./pages/products";
import RestockPage from "./pages/restock";
import StockPage from "./pages/stock";
import CashUpPage from "./pages/cashup";
import ReportsPage from "./pages/reports";
import StaffPage from "./pages/staff";
import ReceiptsPage from "./pages/receipts";
import CustomersPage from "./pages/customers";
import SuppliersPage from "./pages/suppliers";
import PurchasesPage from "./pages/purchases";
import StocktakePage from "./pages/stocktake";
import ExpensesPage from "./pages/expenses";
import ProfitPage from "./pages/profit";
import AuditPage from "./pages/audit";
import SettingsPage from "./pages/settings";
import { getToken } from "./lib/session";
import { Skeleton, useDelayed } from "./components/ui/kit";

function FullPageLoading() {
  const show = useDelayed(true);
  return (
    <output aria-label="Loading" className="flex min-h-screen items-center justify-center bg-background">
      <div className={show ? "flex flex-col items-center gap-3" : "opacity-0"}>
        <div className="grid size-10 place-items-center rounded-xl bg-accent text-sm font-semibold text-accent-foreground">F</div>
        <Skeleton className="h-1 w-24" />
      </div>
    </output>
  );
}

function Protected({ adminOnly, children }: { adminOnly?: boolean; children: React.ReactNode }) {
  const me = useMe();
  if (!getToken() || me.data === null) return <Redirect to="/login" />;
  if (!me.data) return <FullPageLoading />;
  if (adminOnly && me.data.role !== "admin") return <Redirect to="/sales" />;
  return <AppShell user={me.data}>{children}</AppShell>;
}

function App() {
  return (
    <Provider>
      <Switch>
        <Route path="/login" component={LoginPage} />
        <Route path="/signup" component={SignUpPage} />
        <Route path="/" component={HomePage} />
        <Route path="/sales">
          <Protected>
            <SalesPage />
          </Protected>
        </Route>
        <Route path="/restock"><Protected adminOnly><RestockPage /></Protected></Route>
        <Route path="/stock">
          <Protected>
            <StockPage />
          </Protected>
        </Route>
        <Route path="/cashup">
          <Protected>
            <CashUpPage />
          </Protected>
        </Route>
        <Route path="/products">
          <Protected adminOnly>
            <ProductsPage />
          </Protected>
        </Route>
        <Route path="/reports">
          <Protected adminOnly>
            <ReportsPage />
          </Protected>
        </Route>
        <Route path="/staff">
          <Protected adminOnly>
            <StaffPage />
          </Protected>
        </Route>
        <Route path="/receipts">
          <Protected>
            <ReceiptsPage />
          </Protected>
        </Route>
        <Route path="/customers">
          <Protected>
            <CustomersPage />
          </Protected>
        </Route>
        <Route path="/suppliers">
          <Protected adminOnly>
            <SuppliersPage />
          </Protected>
        </Route>
        <Route path="/purchases">
          <Protected adminOnly>
            <PurchasesPage />
          </Protected>
        </Route>
        <Route path="/stocktake">
          <Protected adminOnly>
            <StocktakePage />
          </Protected>
        </Route>
        <Route path="/expenses">
          <Protected adminOnly>
            <ExpensesPage />
          </Protected>
        </Route>
        <Route path="/profit">
          <Protected adminOnly>
            <ProfitPage />
          </Protected>
        </Route>
        <Route path="/audit">
          <Protected adminOnly>
            <AuditPage />
          </Protected>
        </Route>
        <Route path="/settings">
          <Protected adminOnly>
            <SettingsPage />
          </Protected>
        </Route>
        <Route>
          <Redirect to="/sales" />
        </Route>
      </Switch>
    </Provider>
  );
}

export default App;
