import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';

export default function AppLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-civic-bg text-civic-text">
      <Navbar />
      <div className="flex-1 flex flex-col min-h-0">{children || <Outlet />}</div>
    </div>
  );
}
