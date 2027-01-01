import { hasSystemTabBar } from "../../src/presentation/navigation/tabs";
import { PillTabs } from "../../src/presentation/navigation/PillTabs";
import { SystemTabs } from "../../src/presentation/navigation/SystemTabs";

export default hasSystemTabBar ? SystemTabs : PillTabs;
