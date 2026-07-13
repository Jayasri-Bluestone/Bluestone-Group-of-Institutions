const fs = require('fs');
const path = 'd:\\\\webdevelopment\\\\BLUESTONE GROUPS\\\\Front-End\\\\src\\\\components\\\\Admin Panel\\\\Sidebar\\\\BGILeads.jsx';
let code = fs.readFileSync(path, 'utf8');

// Add imports
if (!code.includes('import { useQuery, useQueryClient } from')) {
    code = code.replace(/import React, { useState, useEffect, useRef } from 'react';/, 'import React, { useState, useEffect, useRef } from \'react\';\nimport { useQuery, useQueryClient } from \'@tanstack/react-query\';');
}

const searchStr = '  const fetchLeads = async (pageParam = null, limitParam = null) => {';
const insertion = `
        const customFetch = async (url, fetchOptions) => {
            const queryKey = ['fetchCacheBGI', url];
            const data = await queryClient.fetchQuery({
                queryKey,
                queryFn: async () => {
                    const r = await fetch(url, fetchOptions);
                    const status = r.status;
                    const ok = r.ok;
                    const json = await r.json().catch(() => ({}));
                    return { status, ok, json };
                },
                staleTime: 5 * 60 * 1000,
            });
            return {
                status: data.status,
                ok: data.ok,
                json: async () => data.json
            };
        };
`;

if (!code.includes('const customFetch = async')) {
    let newCode = code.replace(searchStr, searchStr + '\n' + insertion);

    const startIndex = newCode.indexOf(insertion) + insertion.length;
    const endIndex = newCode.indexOf('  const updateStatus = async (leadId, newStatus, leadName = "") => {');

    if (endIndex === -1) {
        console.error("Could not find the end of fetchLeads block.");
        process.exit(1);
    }

    let before = newCode.substring(0, startIndex);
    let inside = newCode.substring(startIndex, endIndex);
    let after = newCode.substring(endIndex);

    inside = inside.replace(/await fetch\(/g, 'await customFetch(');

    newCode = before + inside + after;

    if (!newCode.includes('const queryClient = useQueryClient();')) {
        const componentStart = 'const BGILeads = ({ user }) => {';
        newCode = newCode.replace(componentStart, componentStart + '\n  const queryClient = useQueryClient();');
    }

    fs.writeFileSync(path, newCode);
    console.log('BGILeads.jsx patched successfully!');
} else {
    console.log('Already patched!');
}
