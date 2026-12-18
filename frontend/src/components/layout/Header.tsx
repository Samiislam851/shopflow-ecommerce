import { HeaderActions } from "./HeaderActions";
import { Logo } from "./Logo";
import { SearchBar } from "./SearchBar";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[96rem] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6 lg:px-10">
        <Logo />
        <div className="order-3 w-full md:order-none md:max-w-xl md:flex-1 lg:mx-auto">
          <SearchBar />
        </div>
        <div className="ml-auto md:ml-0">
          <HeaderActions />
        </div>
      </div>
    </header>
  );
}
