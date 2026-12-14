(function(root){'use strict';
function freeQuick(slots,selected){if(!slots[selected])return selected;return slots.slice(0,5).findIndex(p=>!p);}function swap(slots,from,to){if(!Number.isInteger(from)||!Number.isInteger(to)||from===to||from<0||to<0||from>=slots.length||to>=slots.length||!slots[from])return false;[slots[from],slots[to]]=[slots[to],slots[from]];return true;}function ids(slots){return slots.map(p=>p?.id||null);}
root.Room2Inventory={freeQuick,swap,ids};
})(globalThis);
