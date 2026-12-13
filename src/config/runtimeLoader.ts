import axios from "axios";

export interface RuntimeConfig {
  // base urls
  REACT_APP_URL: string;
  SECRET_TOKEN: string;
  // environment
  APP_ENV: string;
  // any other fields
  [key: string]: unknown;
}

// ** write required fields in runtime config here **
// will raise error if any of these fields are missing
const requiredFields: (keyof RuntimeConfig)[] = [
  "REACT_APP_URL",
  "APP_ENV",
  "SECRET_TOKEN",
];

// allowed log envs
const ALLOWED_LOG_ENVS: string[] = ["dev", "uat"];
class RuntimeConfigLoader {
  private config: RuntimeConfig | null = null;
  private loadingPromise: Promise<void> | null = null;
  private initialized: boolean = false;

  async init(configPath: string) {
    if (this.config) return;
    if (this.loadingPromise) return this.loadingPromise;

    // console.log("Loading runtime config from:", configPath);
    this.loadingPromise = axios
      .get<Partial<RuntimeConfig>>(configPath)
      .then((response) => {
        const cfg = response.data;

        if (!cfg) {
          throw new Error("config.json is not found or empty");
        }

        const missingFields = requiredFields.filter(
          (key) => cfg[key] === undefined || cfg[key] === null
        );

        if (missingFields.length > 0) {
          throw new Error(
            `missing required fields in runtime config: [${missingFields.join(
              ", "
            )}]`
          );
        }

        if (ALLOWED_LOG_ENVS.includes(cfg.APP_ENV as string)) {
          console.log("---- Runtime Config ----");
          Object.entries(cfg).forEach(([k, v]) =>
            console.log(`- ${k}:`, v)
          );
        }

        this.config = cfg as RuntimeConfig;
      });

    return this.loadingPromise;
  }

  async get(prop: keyof RuntimeConfig): Promise<unknown> {
    if (!this.initialized && this.loadingPromise) {
      await this.loadingPromise;
      this.initialized = true;
    }
    return this.config?.[prop];
  }
}

const loader = new RuntimeConfigLoader();
export const initRuntimeConfig = (configPath: string) => loader.init(configPath);

export const runtimeConfig = loader;

