import { BrowserRouter, Route, Routes } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import AuthButtons from "./components/AuthButton";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import VerifyEmail from "./pages/VerifyEmail";
import LinkStatus from "./pages/LinkStatus";
import "./App.css";

function App() {
  const content = (
    <BrowserRouter>
      <AuthButtons />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/link-disabled" element={<LinkStatus status="paused" />} />
        <Route path="/link-invalid" element={<LinkStatus status="invalid" />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  );
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  return googleClientId ? (
    <GoogleOAuthProvider clientId={googleClientId}>{content}</GoogleOAuthProvider>
  ) : (
    content
  );
}

export default App;
