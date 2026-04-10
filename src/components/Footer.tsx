import { Link } from "react-router-dom";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="fixed bottom-0 left-0 right-0 py-3 px-6 z-10 pointer-events-none">
      <div className="flex justify-between items-end">
        {/* Legal links - left side */}
        <div className="pointer-events-auto text-[10px] text-muted-foreground opacity-60 space-x-2">
          <Link to="/terms" className="hover:text-primary hover:opacity-100 transition-opacity">Terms</Link>
          <span>•</span>
          <Link to="/privacy" className="hover:text-primary hover:opacity-100 transition-opacity">Privacy</Link>
          <span>•</span>
          <Link to="/safeguarding" className="hover:text-primary hover:opacity-100 transition-opacity">Safeguarding</Link>
          <span>•</span>
          <Link to="/guardian" className="hover:text-primary hover:opacity-100 transition-opacity">Parent Portal</Link>
        </div>
        
        {/* Branding - right side */}
        <div className="text-right space-y-0.5 select-none">
          <div className="text-muted-foreground opacity-70 font-medium text-xs tracking-wide">
            TandemLearn™ © {currentYear} — Developed by Walt C.
          </div>
          <div className="text-muted-foreground opacity-50 font-normal text-[10px]">
            v0.3
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
