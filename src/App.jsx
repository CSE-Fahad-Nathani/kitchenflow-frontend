import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import BottomNavigation from "./components/BottomNavigation";

import Home from "./pages/Home/Home";
import Customers from "./pages/Customers/Customers";
import Dishes from "./pages/Dishes/Dishes";
import BillTypeChooser from "./pages/Orders/BillTypeChooser";
import Orders from "./pages/Orders/Orders";
import MonthlyTiffin from "./pages/MonthlyTiffin/MonthlyTiffin";
import DatewiseBill from "./pages/DatewiseBill/DatewiseBill";
import CalendarBill from "./pages/CalendarBill/CalendarBill";
import History from "./pages/History/History";
import SundayMenu from "./pages/SundayMenu/SundayMenu";
import Analysis from "./pages/Analysis/Analysis";
import Credits from "./pages/Credits/Credits";
import Settings from "./pages/Settings/Settings";
import ToastLab from "./pages/ToastLab/ToastLab";
import DeliveryRoute from "./pages/DeliveryRoute/DeliveryRoute";
import KitchenList from "./pages/KitchenList/KitchenList";
import KitchenListUI from "./pages/KitchenListUI/KitchenListUI";
import Billboard from "./pages/Billboard/Billboard";
import BillDesigns from "./pages/BillDesigns/BillDesigns";
import HistoryDesign from "./pages/HistoryDesign/HistoryDesign";
import NewDesignBill from "./pages/NewDesignBill/NewDesignBill";

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#FAF8F5] pb-20">
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace />} />

          <Route path="/home" element={<Home />} />
          <Route path="/orders" element={<BillTypeChooser />} />
          <Route path="/orders/standard" element={<Orders />} />
          <Route path="/orders/monthly-tiffin" element={<MonthlyTiffin />} />
          <Route path="/orders/datewise" element={<DatewiseBill />} />
          <Route path="/orders/calendar" element={<CalendarBill />} />
          <Route path="/history" element={<History />} />
          <Route path="/delivery-route" element={<DeliveryRoute />} />
          <Route path="/kitchen-list" element={<KitchenList />} />
          <Route path="/kitchen-list-UI" element={<KitchenListUI />} />
          <Route path="/billboard" element={<Billboard />} />

          <Route path="/credits" element={<Credits />} />
          <Route path="/credits/today" element={<Credits />} />

          <Route path="/customers" element={<Customers />} />
          <Route path="/dishes" element={<Dishes />} />
          <Route path="/sunday-menu" element={<SundayMenu />} />
          <Route path="/analysis" element={<Analysis />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/toast" element={<ToastLab />} />
          <Route path="/billDesigns" element={<BillDesigns />} />
          <Route path="/historyDesign" element={<HistoryDesign />} />
          <Route path="/newDesignBill" element={<NewDesignBill />} />

          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>

        <BottomNavigation />
      </div>
    </BrowserRouter>
  );
}

export default App;
