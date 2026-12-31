import { staticViews } from "./illustrations";
import Portfolio from "./portfolio";

export default function Home() {
  return <Portfolio views={staticViews()} />;
}
