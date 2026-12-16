import { BrowserRouter, Route, Routes } from "react-router-dom";
import Wizard from "./pages/Wizard";
import SharedReport from "./pages/SharedReport";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Wizard />} />
        <Route path="/r/:id" element={<SharedReport />} />
      </Routes>
    </BrowserRouter>
  );
}
