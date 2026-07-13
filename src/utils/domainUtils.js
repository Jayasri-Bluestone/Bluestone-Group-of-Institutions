export const getDomainIdLabel = (domainName) => {
    const d = (domainName || '').toLowerCase();
    if (d.includes('overseas')) return 'BOC ID';
    if (d.includes('preschool')) return 'BIPS ID';
    if (d.includes('ias')) return 'BIAS ID';
    if (d.includes('techpark')) return 'BTP ID';
    if (d.includes('placement')) return 'BPL ID';
    if (d.includes('language')) return 'BLH ID';
    if (d.includes('sport')) return 'BES ID';
    if (d.includes('startup')) return 'BS ID';
    return 'CAMS ID';
};
