const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="fixed bottom-0 right-0 py-3 px-6 z-10 pointer-events-none">
      <div className="text-right space-y-0.5 select-none">
        <div className="text-muted-foreground opacity-70 font-medium text-xs tracking-wide">
          © {currentYear} StratedgeAI
        </div>
        <div className="text-muted-foreground opacity-50 font-normal text-[10px]">
          Developed by Walt C
        </div>
      </div>
    </footer>
  );
};

export default Footer;
