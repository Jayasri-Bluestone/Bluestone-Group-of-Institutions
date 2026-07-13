const fs = require('fs');
let c = fs.readFileSync('src/components/Admin Panel/Sidebar/Domain.jsx', 'utf8');
if (!c.includes('Check,')) {
    c = c.replace(/import \{([^}]+)\} from 'lucide-react';/, "import {$1, Check, X} from 'lucide-react';");
    fs.writeFileSync('src/components/Admin Panel/Sidebar/Domain.jsx', c);
    console.log("Fixed import");
} else {
    console.log("Already fixed");
}
