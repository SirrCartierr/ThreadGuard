export const panelCSS = `
:host{all:initial;position:fixed!important;inset:auto 22px 24px auto!important;z-index:2147483600!important;display:block!important;max-width:calc(100vw - 32px);font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#fff;color-scheme:dark}
*{box-sizing:border-box}
[hidden]{display:none!important}
button,select{font:inherit;cursor:pointer;color:inherit;border:none;background:none;padding:0}
button{transition:background .16s,box-shadow .16s}
button:focus-visible,select:focus-visible{outline:2px solid #ff8093;outline-offset:-2px}
.panel,.dock{background:linear-gradient(125deg,#ffffff22,transparent 26%,#ffffff06 78%,#ffffff14),radial-gradient(ellipse at top right,#a920443d,transparent 54%),#110d1bd9;backdrop-filter:blur(32px) saturate(165%);border:1px solid #ffffff36;border-top-color:#ffffff63;box-shadow:inset 0 1px 2px #ffffff19,inset 0 -1px #ffffff12,0 18px 66px #11000b48,0 3px 12px #09010c24}
.dock,.bar,header,.line,nav,.actions{display:flex;align-items:center}
.dock{border-radius:30px;padding:5px 9px 5px 15px;gap:5px}
.mark,.brand span,.back{color:#ff637b}
.mark{font-size:20px}
.bar{gap:9px;padding:5px 0;font-size:14px;letter-spacing:-.35px}
.total,.toggle,.tag{font-size:11px;font-weight:550;border-radius:18px;background:#ffffff12;padding:5px 9px;color:#ede7f0;letter-spacing:0;white-space:nowrap}
.total,.toggle[aria-pressed=true]{background:#f626511f;color:#ff9aab;box-shadow:inset 0 0 0 1px #ff637b54}
.panel{width:min(376px,calc(100vw - 32px));border-radius:25px;display:flex;flex-direction:column;max-height:calc(100dvh - 110px);overflow:hidden}
header{padding:17px 14px 15px 20px;gap:7px}
.brand{font-size:19px;letter-spacing:-.8px;margin-right:auto}
.icon,.exit{font-size:20px;line-height:28px;width:28px;height:28px;border-radius:50%;color:#d5cad5}
button:hover{background:#ffffff15}
nav{gap:4px;padding:0 12px 13px;flex-wrap:wrap}
.tab{font-size:12px;padding:7px 9px;border-radius:16px;color:#d7ceda;flex:auto}
.tab[aria-pressed=true],.filter{background:linear-gradient(165deg,#fb4a62,#c91136);box-shadow:inset 0 1px 1px #ffffff7a,0 3px 12px #d611393b;color:white}
.list{overflow:auto;overscroll-behavior:contain;min-height:0;border-top:1px solid #ffffff1a;scrollbar-width:thin;scrollbar-color:#ffffff50 transparent}
.message{display:block;text-align:left;width:100%;border-bottom:1px solid #ffffff12;padding:13px 19px}
.line{gap:10px;justify-content:space-between}
.sender,.subject{white-space:nowrap;text-overflow:ellipsis;overflow:hidden;display:block}
.sender{font-size:14px;font-weight:600}
.subject{font-size:13px;color:#cac5d3;margin-top:3px}
.tag{font-size:11px;padding:3px 9px}
.warning{background:#f72d5123;border-radius:12px;color:#ffa3b0}
.status{padding:13px 18px;color:#c6becd;font-size:12px;border-top:1px solid #ffffff20;text-align:center}
.risk-card,.risk-link{padding:13px 15px;background:linear-gradient(125deg,#f72d5121,#ff63800c);border:1px solid #ff809839;box-shadow:inset 0 1px #ffffff12;border-radius:16px;color:#ffb4c1;font-size:13px;line-height:1.5;margin:12px 0}
.risk-card strong{font-size:14px;color:#ffd1d7}
.risk-card ul{margin:7px 0;padding-left:18px}
.risk-card p{color:#f5e7ed;margin:8px 0 0}
.detail{padding:16px 20px 21px;overflow-wrap:anywhere}
.back{font-size:13px;font-weight:600}
h2{font-size:19px;line-height:1.28;margin:12px 0 5px;letter-spacing:-.4px}
p{margin:8px 0}
.address,.evidence,.reason{font-size:12px;color:#d9d2de}
.snippet,.detail .warning{padding:14px;font-size:13px}
.snippet{border:1px solid #ffffff19;border-radius:14px;background:#08040f58;margin:16px 0}
label{display:block;font-size:12px;margin:16px 0 6px}
.remember:not([hidden]){display:flex;align-items:flex-start;gap:10px;padding:12px 14px;margin:14px 0 0;color:#f1e9f4;font-size:13px;line-height:1.45;overflow-wrap:anywhere;cursor:pointer;border:1px solid #ffffff21;border-radius:14px;background:linear-gradient(115deg,#ffffff0f,#ffffff04);box-shadow:inset 0 1px #ffffff0a}
.remember input{flex:none;margin:2px 0 0;width:16px;height:16px;accent-color:#e43c58;cursor:pointer}
select,.keep{background:#ffffff10;border:1px solid #ffffff26}
select{width:100%;display:block;margin-top:6px;padding:10px 12px;border-radius:12px;font-size:14px}
option{background:#201b27}
.actions{gap:10px;margin-top:17px}
.actions button{padding:11px 12px;flex:auto;border-radius:18px;font-weight:600;font-size:13px}
.empty{padding:25px 12px;text-align:center;color:#dfd8e8}
@media(max-width:520px){:host{right:16px!important;bottom:14px!important}.panel{max-height:calc(100dvh - 36px)}}
@media(prefers-reduced-transparency:reduce){.panel,.dock{background:#16131e;backdrop-filter:none}}
@media(prefers-reduced-motion:reduce){button{transition:none}}
`;
