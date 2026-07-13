const fs = require('fs');
const path = 'd:\\\\webdevelopment\\\\BLUESTONE GROUPS\\\\Front-End\\\\src\\\\components\\\\Admin Panel\\\\Sidebar\\\\Domain.jsx';
let code = fs.readFileSync(path, 'utf8');

const searchStr = 'const fetchDomainData = useCallback(async (pageParam = null, limitParam = null, options = {}) => {';
const insertion = `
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

let newCode = code.replace(searchStr, searchStr + '\n' + insertion);

const startIndex = newCode.indexOf(insertion) + insertion.length;
const endIndex = newCode.indexOf('}, [user, domain, pageSize, categoryFilter, interestFilter');

let before = newCode.substring(0, startIndex);
let inside = newCode.substring(startIndex, endIndex);
let after = newCode.substring(endIndex);

inside = inside.replace(/await fetch\(/g, 'await customFetch(');

newCode = before + inside + after;

// Add queryClient initialization if it doesn't exist
if (!newCode.includes('const queryClient = useQueryClient();')) {
    const componentStart = 'const DomainPage = ({ domain, user }) => {';
    newCode = newCode.replace(componentStart, componentStart + '\n    const queryClient = useQueryClient();');
}

fs.writeFileSync(path, newCode);
console.log('Domain.jsx patched successfully!');
