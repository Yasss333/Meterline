import { BrowserRouter, Route, Routes } from "react-router-dom";
import Wizard from "./pages/Wizard";
import SharedReport from "./pages/SharedReport";
import Landing from "./pages/Landing";
import AppShell from "./components/AppShell";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route element={<AppShell />}>
          <Route path="/calculator" element={<Wizard />} />
          <Route path="/r/:id" element={<SharedReport />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
