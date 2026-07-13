const fs = require('fs');
const file = 'src/components/Admin Panel/Sidebar/Domain.jsx';
let content = fs.readFileSync(file, 'utf8');

// Fix imports
if (!content.includes('Check,')) {
    content = content.replace(/import \{([^}]+)\} from ['"]lucide-react['"];/, (match, p1) => {
        return `import {${p1}, Check, X} from 'lucide-react';`;
    });
} else if (!content.includes('Check ')) {
     content = content.replace(/import \{([^}]+)\} from ['"]lucide-react['"];/, (match, p1) => {
        return `import {${p1}, Check, X} from 'lucide-react';`;
    });
}

// Fix bad URLs
content = content.replace(/http:\/\/localhost:5005\$\{API_BASE_URL_PORTAL\}/g, '${API_BASE_URL_PORTAL}');
content = content.replace(/http:\/\/localhost:5005\$\{API_BASE_URL\}/g, '${API_BASE_URL}');
content = content.replace(/http:\/\/localhost:5002\$\{API_BASE_URL\}/g, '${API_BASE_URL}');
content = content.replace(/http:\/\/localhost:5002\$\{API_BASE_URL_PORTAL\}/g, '${API_BASE_URL_PORTAL}');

fs.writeFileSync(file, content);
console.log("Domain.jsx fixed!");
