import { House, ShoppingCart, History, ChartColumn } from "lucide-react";
import { NavLink } from "react-router-dom";

const menus = [
  {
    label: "Home",
    path: "/home",
    icon: House,
  },
  {
    label: "Orders",
    path: "/orders",
    icon: ShoppingCart,
  },
  {
    label: "History",
    path: "/history",
    icon: History,
  },
  {
    label: "Analysis",
    path: "/analysis",
    icon: ChartColumn,
  },
];

const BottomNavigation = () => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-stone-200/80 pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-around h-16 max-w-md mx-auto px-2">
        {menus.map((menu) => {
          const Icon = menu.icon;

          return (
            <NavLink
              key={menu.path}
              to={menu.path}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center w-full h-full transition-colors ${
                  isActive ? "text-orange-600" : "text-stone-400"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex items-center justify-center w-11 h-7 rounded-full transition-colors ${
                      isActive ? "bg-orange-50" : "bg-transparent"
                    }`}
                  >
                    <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
                  </span>
                  <span
                    className={`mt-0.5 text-[11px] leading-none ${
                      isActive ? "font-semibold" : "font-medium"
                    }`}
                  >
                    {menu.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNavigation;
