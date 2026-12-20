export const RELEASE_VERSION='6.1.13';
const labels={"6.1.13": "1.0.4", "6.1.5": "1.0", "6.1.4": "1.0", "6.1.12": "1.0.3", "6.1.11": "1.0.2", "6.1.10": "1.0.1"};
export const displayRelease=value=>labels[value]||value;
export const rememberLabel=(build,label)=>labels[build]=label;
