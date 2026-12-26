export const RELEASE_VERSION='6.1.23';
const labels={"6.1.23": "1.0.13", "6.1.22": "1.0.12", "6.1.21": "1.0.11", "6.1.20": "1.0.10", "6.1.19": "1.0.9", "6.1.18": "1.0.8", "6.1.17": "1.0.7", "6.1.16": "1.0.6", "6.1.15": "1.0.6", "6.1.14": "1.0.5", "6.1.13": "1.0.4", "6.1.5": "1.0", "6.1.4": "1.0", "6.1.12": "1.0.3", "6.1.11": "1.0.2", "6.1.10": "1.0.1"};
export const displayRelease=value=>labels[value]||value;
export const rememberLabel=(build,label)=>labels[build]=label;
