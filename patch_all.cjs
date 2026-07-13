const fs = require('fs');

// ── DOMAIN.JSX ──────────────────────────────────────────────────────────────
const domainPath = 'd:\\webdevelopment\\BLUESTONE GROUPS\\Front-End\\src\\components\\Admin Panel\\Sidebar\\Domain.jsx';
let domain = fs.readFileSync(domainPath, 'utf8');

// 1. Add import at top
if (!domain.includes("from '@tanstack/react-query'")) {
    domain = domain.replace(
        "import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';",
        "import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';\nimport { useQueryClient } from '@tanstack/react-query';"
    );
    console.log('Domain: added import');
} else {
    console.log('Domain: import already present');
}

// 2. Add useQueryClient init inside component
if (!domain.includes('const queryClient = useQueryClient();')) {
    domain = domain.replace(
        'const DomainPage = ({ domain, user }) => {',
        'const DomainPage = ({ domain, user }) => {\n    const queryClient = useQueryClient();'
    );
    console.log('Domain: added queryClient hook');
} else {
    console.log('Domain: queryClient hook already present');
}

// 3. Add customFetch inside fetchDomainData (after the function signature line)
const domainFetchSig = 'const fetchDomainData = useCallback(async (pageParam = null, limitParam = null, options = {}) => {';
const domainCustomFetch = `
        const customFetch = async (url, fetchOptions) => {
            const queryKey = ['fetchCache', url];
            const data = await queryClient.fetchQuery({
                queryKey,
                queryFn: async () => {
                    const r = await fetch(url, fetchOptions);
                    const status = r.status;
                    const ok = r.ok;
                    const json = await r.json().catch(() => ({}));
                    return { status, ok, json };
                },
                staleTime: options.force ? 0 : (options.silent ? 10000 : 5 * 60 * 1000),
            });
            return {
                status: data.status,
                ok: data.ok,
                json: async () => data.json
            };
        };
`;

if (!domain.includes('const customFetch = async (url, fetchOptions)')) {
    // Insert customFetch right after the function signature
    domain = domain.replace(domainFetchSig, domainFetchSig + domainCustomFetch);

    // Now replace `await fetch(` with `await customFetch(` ONLY inside fetchDomainData
    const startIdx = domain.indexOf(domainCustomFetch) + domainCustomFetch.length;
    const endIdx = domain.indexOf('}, [user, domain, pageSize, categoryFilter, interestFilter, statusFilter, searchTerm, viewMode, sortBy, sortOrder, assignedTo, todayOnly, drillDate, drillStartDate, drillEndDate, companyFilter, sourceTypeFilter]);');
    
    let before = domain.substring(0, startIdx);
    let inside = domain.substring(startIdx, endIdx);
    let after = domain.substring(endIdx);

    inside = inside.replace(/await fetch\(/g, 'await customFetch(');
    domain = before + inside + after;
    console.log('Domain: added customFetch and replaced fetch calls');
} else {
    console.log('Domain: customFetch already present');
}

// 4. Replace fetchDomainData(data.page) calls with cache-invalidating version
domain = domain.replace(
    /fetchDomainData\(data\.page\)/g,
    "queryClient.invalidateQueries({ queryKey: ['fetchCache'] }).then(() => fetchDomainData(data.page, pageSize, { force: true }))"
);

fs.writeFileSync(domainPath, domain);
console.log('Domain.jsx patched successfully!\n');

// ── BGILeads.JSX ─────────────────────────────────────────────────────────────
const bgiPath = 'd:\\webdevelopment\\BLUESTONE GROUPS\\Front-End\\src\\components\\Admin Panel\\Sidebar\\BGILeads.jsx';
let bgi = fs.readFileSync(bgiPath, 'utf8');

// Verify import is there (we already added it above)
if (!bgi.includes("from '@tanstack/react-query'")) {
    console.log('BGILeads: import NOT found - adding...');
    bgi = bgi.replace(
        'import React, { useEffect, useMemo, useState, useRef } from "react";',
        'import React, { useEffect, useMemo, useState, useRef } from "react";\nimport { useQueryClient } from \'@tanstack/react-query\';'
    );
} else {
    console.log('BGILeads: import already present');
}

// Add useQueryClient hook inside component
if (!bgi.includes('const queryClient = useQueryClient();')) {
    bgi = bgi.replace(
        'const BGILeads = ({ user }) => {',
        'const BGILeads = ({ user }) => {\n  const queryClient = useQueryClient();'
    );
    console.log('BGILeads: added queryClient hook');
} else {
    console.log('BGILeads: queryClient hook already present');
}

// Add customFetch inside fetchLeads
const bgiFetchSig = '  const fetchLeads = async (pageParam = null, limitParam = null) => {';
const bgiCustomFetch = `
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

if (!bgi.includes('const customFetch = async (url, fetchOptions)')) {
    bgi = bgi.replace(bgiFetchSig, bgiFetchSig + bgiCustomFetch);

    const startIdx = bgi.indexOf(bgiCustomFetch) + bgiCustomFetch.length;
    const endIdx = bgi.indexOf('  const updateStatus = async (leadId, newStatus, leadName = "") => {');

    if (endIdx === -1) {
        console.error('BGILeads: Could not find end of fetchLeads block!');
        process.exit(1);
    }

    let before = bgi.substring(0, startIdx);
    let inside = bgi.substring(startIdx, endIdx);
    let after = bgi.substring(endIdx);

    inside = inside.replace(/await fetch\(/g, 'await customFetch(');
    bgi = before + inside + after;
    console.log('BGILeads: added customFetch and replaced fetch calls');
} else {
    console.log('BGILeads: customFetch already present');
}

// Replace fetchLeads(data.page || 1, pageSize) with cache invalidation
bgi = bgi.replace(
    /fetchLeads\(data\.page \|\| 1, pageSize\)/g,
    "queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => fetchLeads(data.page || 1, pageSize))"
);

fs.writeFileSync(bgiPath, bgi);
console.log('BGILeads.jsx patched successfully!');
