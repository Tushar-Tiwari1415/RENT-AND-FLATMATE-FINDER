import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import PrivateRoute from "./components/PrivateRoute";
import { SocketProvider } from "./context/SocketContext";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Listings from "./pages/Listings";
import ListingDetail from "./pages/ListingDetail";
import NewListing from "./pages/NewListing";
import OwnerDashboard from "./pages/OwnerDashboard";
import TenantProfile from "./pages/TenantProfile";
import TenantDashboard from "./pages/TenantDashboard";
import ChatList from "./pages/ChatList";
import ChatRoom from "./pages/ChatRoom";
import AdminDashboard from "./pages/AdminDashboard";

function App() {
  return (
    <SocketProvider>
      <Navbar />
      <Routes>
        <Route path="/" element={<Listings />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/listings" element={<Listings />} />
        <Route path="/listings/:id" element={<ListingDetail />} />

        <Route
          path="/owner/dashboard"
          element={
            <PrivateRoute roles={["owner"]}>
              <OwnerDashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/owner/new-listing"
          element={
            <PrivateRoute roles={["owner"]}>
              <NewListing />
            </PrivateRoute>
          }
        />

        <Route
          path="/tenant/profile"
          element={
            <PrivateRoute roles={["tenant"]}>
              <TenantProfile />
            </PrivateRoute>
          }
        />
        <Route
          path="/tenant/dashboard"
          element={
            <PrivateRoute roles={["tenant"]}>
              <TenantDashboard />
            </PrivateRoute>
          }
        />

        <Route
          path="/chat"
          element={
            <PrivateRoute roles={["tenant", "owner"]}>
              <ChatList />
            </PrivateRoute>
          }
        />
        <Route
          path="/chat/:interestId"
          element={
            <PrivateRoute roles={["tenant", "owner"]}>
              <ChatRoom />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <PrivateRoute roles={["admin"]}>
              <AdminDashboard />
            </PrivateRoute>
          }
        />

        <Route path="*" element={<div className="page-container">Page not found</div>} />
      </Routes>
    </SocketProvider>
  );
}

export default App;
