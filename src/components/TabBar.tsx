/* Navigation at the bottom of a phone (CSS hides it from 640 px up). Not shown while a round or exam runs.
   Four places and "More", which opens a sheet with Search, Help, Settings and the theme.
   Safe areas: the CSS pads .tab-bar with env(safe-area-inset-bottom) and the sides. */
import { useRef, useState } from "react";
import { useApp } from "../context";
import { mainItems } from "../nav";
import { routeToHash, tabOfRoute, type Route } from "../router";
import { Icon } from "./Icon";
import { MoreSheet } from "./MoreSheet";
import { NavLink } from "./NavLink";

export function TabBar() {
  const { state } = useApp();
  // The sheet belongs to the screen it was opened on: Back, Forward or a link elsewhere closes it
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const isMoreOpen = openedOn === routeToHash(state.route);
  const moreButton = useRef<HTMLButtonElement>(null);
  const activeTab = tabOfRoute(state.route);

  // Escape, the backdrop and Close give the focus back to the tab. A chosen place has its own screen to focus,
  // unless it is the screen already open.
  function closeMore() {
    setOpenedOn(null);
    moreButton.current?.focus();
  }

  function closeAfterChoosing(target: Route) {
    setOpenedOn(null);
    if (routeToHash(target) === routeToHash(state.route)) moreButton.current?.focus();
  }

  return (
    <>
      <nav className="tab-bar" aria-label="Main">
        {mainItems(state.catalogs).map((item) => (
          <NavLink
            key={item.name}
            className="tab"
            route={item.route}
            isCurrent={item.name === activeTab}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </NavLink>
        ))}
        <button
          ref={moreButton}
          className="tab"
          type="button"
          aria-haspopup="dialog"
          aria-expanded={isMoreOpen}
          aria-current={activeTab === "more" ? "page" : undefined}
          onClick={() => setOpenedOn(routeToHash(state.route))}
        >
          <Icon name="more" />
          <span>More</span>
        </button>
      </nav>
      {isMoreOpen ? <MoreSheet onClose={closeMore} onChoose={closeAfterChoosing} /> : null}
    </>
  );
}
