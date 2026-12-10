export const RELEASE_VERSION='6.1.4';
const labels={"6.1.4": "1.0"};
export const displayRelease=value=>labels[value]||value;
export const rememberLabel=(build,label)=>labels[build]=label;
