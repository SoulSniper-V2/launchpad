import { boat } from "./boat";
import type { Provider } from "./config";
import type { Driver } from "./driver";
import { instabox } from "./instabox";

export const drivers: Record<Provider, Driver> = { boat, instabox };

export const driverFor = (p: Provider | undefined): Driver => drivers[p ?? "boat"];
