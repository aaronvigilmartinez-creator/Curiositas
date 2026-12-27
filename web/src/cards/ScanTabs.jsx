import { NavLink } from "react-router-dom";

export default function ScanTabs() {
  return (
    <div className="ca-tabs">
      <NavLink to="/cards/scan" end>One card</NavLink>
      <NavLink to="/cards/scan/group">Group photo</NavLink>
    </div>
  );
}
