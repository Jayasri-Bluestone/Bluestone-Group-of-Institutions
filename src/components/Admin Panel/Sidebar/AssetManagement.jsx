import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { Plus, Trash2, Edit3, Monitor, Smartphone, Headphones, Box, Search, CheckCircle2, Circle, Plug, Mouse, Keyboard, Briefcase, History, X, Download } from 'lucide-react';
import { API_BASE_URL_PORTAL } from '../../../apiConfig';
import Pagination from '../Layout/Pagination';
import { exportToExcel } from '../../../utils/exportExcel';

const AssetManagement = () => {
    const [assets, setAssets] = useState([]);
    const [users, setUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');
    
    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    // History states
    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
    const [selectedAssetForHistory, setSelectedAssetForHistory] = useState(null);
    const [assetHistory, setAssetHistory] = useState([]);
    const [isHistoryLoading, setIsHistoryLoading] = useState(false);
    
    // Modal states
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    
    const [formData, setFormData] = useState({
        id: null,
        category: 'Laptop',
        asset_name: '',
        brand: '',
        model: '',
        login_username: '',
        login_password: '',
        approx_value: '',
        assigned_to: '',
        custom_assigned_name: '',
        has_charger: false
    });

    // Dynamic category handling
    const predefinedCategories = ['Laptop', 'Mobile', 'Accessory'];
    const predefinedAccessories = ['Mouse', 'Keyboard', 'Mic', 'Headphones', 'Laptop Bag', 'Gadgets'];
    const [dynamicCategories, setDynamicCategories] = useState([]);
    const [isAddingNewCategory, setIsAddingNewCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [isAddingNewAccessory, setIsAddingNewAccessory] = useState(false);
    const [newAccessoryName, setNewAccessoryName] = useState('');

    const fetchAssets = async () => {
        try {
            const res = await fetch(`${API_BASE_URL_PORTAL}/api/assets`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            if (res.ok) {
                const data = await res.json();
                setAssets(data);
                
                // Extract dynamic categories
                const categories = [...new Set(data.map(a => a.category))];
                const custom = categories.filter(c => !predefinedCategories.includes(c));
                setDynamicCategories(custom);
            }
        } catch (err) {
            console.error("Failed to fetch assets", err);
        }
    };

    const fetchUsers = async () => {
        try {
            const res = await fetch(`${API_BASE_URL_PORTAL}/api/staff-directory`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            if (res.ok) {
                const data = await res.json();
                setUsers(data);
            }
        } catch (err) {
            console.error("Failed to fetch users", err);
        }
    };

    useEffect(() => {
        const loadData = async () => {
            setIsLoading(true);
            await fetchAssets();
            await fetchUsers();
            setIsLoading(false);
        };
        loadData();
    }, []);

    const allCategories = [...predefinedCategories, ...dynamicCategories];

    // Stats calculations
    const stats = useMemo(() => {
        const calc = {};
        
        // Handle main categories: Laptop and Mobile
        ['Laptop', 'Mobile'].forEach(cat => {
            const catAssets = assets.filter(a => a.category === cat);
            if (catAssets.length > 0 || cat === 'Laptop' || cat === 'Mobile') {
                const totalValue = catAssets.reduce((sum, a) => sum + (Number(a.approx_value) || 0), 0);
                calc[cat] = { count: catAssets.length, value: totalValue, isCategory: true };
            }
        });

        // Handle Accessories sub-types
        assets.filter(a => a.category === 'Accessory').forEach(a => {
            const name = a.asset_name || 'Other Accessory';
            if (!calc[name]) {
                calc[name] = { count: 0, value: 0, isAccessory: true };
            }
            calc[name].count += 1;
            calc[name].value += (Number(a.approx_value) || 0);
        });

        // Handle Dynamic Categories (other than Laptop, Mobile, Accessory)
        dynamicCategories.filter(c => !['Laptop', 'Mobile', 'Accessory'].includes(c)).forEach(cat => {
            const catAssets = assets.filter(a => a.category === cat);
            const totalValue = catAssets.reduce((sum, a) => sum + (Number(a.approx_value) || 0), 0);
            calc[cat] = { count: catAssets.length, value: totalValue, isCategory: true };
        });

        return calc;
    }, [assets, dynamicCategories]);

    const handleOpenModal = (asset = null) => {
        if (asset) {
            setFormData({
                id: asset.id,
                category: asset.category,
                asset_name: asset.asset_name || '',
                brand: asset.brand || '',
                model: asset.model || '',
                login_username: asset.login_username || '',
                login_password: asset.login_password || '',
                approx_value: asset.approx_value || '',
                assigned_to: asset.assigned_to || '',
                custom_assigned_name: asset.custom_assigned_name || '',
                has_charger: Boolean(asset.has_charger)
            });
            setIsEditing(true);
            setIsAddingNewCategory(!predefinedCategories.includes(asset.category));
            setIsAddingNewAccessory(asset.category === 'Accessory' && !predefinedAccessories.includes(asset.asset_name));
        } else {
            setFormData({
                id: null,
                category: 'Laptop',
                asset_name: '',
                brand: '',
                model: '',
                login_username: '',
                login_password: '',
                approx_value: '',
                assigned_to: '',
                custom_assigned_name: '',
                has_charger: false
            });
            setIsEditing(false);
            setIsAddingNewCategory(false);
        }
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setNewCategoryName('');
        setNewAccessoryName('');
        setIsAddingNewAccessory(false);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        
        let finalCategory = formData.category;
        if (finalCategory === 'new_category' && newCategoryName.trim()) {
            finalCategory = newCategoryName.trim();
        }

        let finalAssetName = formData.asset_name;
        if (formData.category === 'Accessory' && finalAssetName === 'new_accessory' && newAccessoryName.trim()) {
            finalAssetName = newAccessoryName.trim();
        }

        if (!finalCategory) {
            toast.error("Category is required");
            return;
        }

        const payload = {
            ...formData,
            category: finalCategory,
            asset_name: finalAssetName,
            assigned_to: formData.assigned_to || null
        };

        const tid = toast.loading(isEditing ? "Updating asset..." : "Adding asset...");
        try {
            const url = isEditing 
                ? `${API_BASE_URL_PORTAL}/api/assets/${formData.id}`
                : `${API_BASE_URL_PORTAL}/api/assets`;
            const method = isEditing ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error();
            
            toast.success(isEditing ? "Asset updated successfully!" : "Asset added successfully!", { id: tid });
            handleCloseModal();
            fetchAssets();
        } catch (err) {
            toast.error("Failed to save asset", { id: tid });
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this asset?")) return;
        
        const tid = toast.loading("Deleting asset...");
        try {
            const res = await fetch(`${API_BASE_URL_PORTAL}/api/assets/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            if (!res.ok) throw new Error();
            toast.success("Asset deleted successfully!", { id: tid });
            fetchAssets();
        } catch (err) {
            toast.error("Failed to delete asset", { id: tid });
        }
    };

    const fetchHistory = async (asset) => {
        setIsHistoryLoading(true);
        setSelectedAssetForHistory(asset);
        setIsHistoryModalOpen(true);
        try {
            const res = await fetch(`${API_BASE_URL_PORTAL}/api/assets/${asset.id}/history`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            if (res.ok) {
                const data = await res.json();
                setAssetHistory(data);
            }
        } catch (err) {
            console.error("Failed to fetch history", err);
            toast.error("Failed to load history");
        } finally {
            setIsHistoryLoading(false);
        }
    };

    const categories = useMemo(() => {
        const cats = assets.map(a => a.category);
        return ['all', ...new Set(cats)];
    }, [assets]);

    const filteredAssets = assets.filter(a => {
        const query = searchQuery.toLowerCase();
        const matchesQuery = (
            (a.asset_name && a.asset_name.toLowerCase().includes(query)) ||
            (a.brand && a.brand.toLowerCase().includes(query)) ||
            (a.model && a.model.toLowerCase().includes(query)) ||
            (a.category && a.category.toLowerCase().includes(query)) ||
            (a.assigned_to_name && a.assigned_to_name.toLowerCase().includes(query)) ||
            (a.custom_assigned_name && a.custom_assigned_name.toLowerCase().includes(query))
        );
        const matchesCategory = categoryFilter === 'all' || a.category === categoryFilter;
        return matchesQuery && matchesCategory;
    });

    // Pagination Logic
    const totalItems = filteredAssets.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentAssets = filteredAssets.slice(indexOfFirstItem, indexOfLastItem);

    const handlePageChange = (page) => {
        if (page >= 1 && page <= totalPages) {
            setCurrentPage(page);
        }
    };

    const getIconForCategory = (cat) => {
        const lower = cat.toLowerCase();
        if (lower.includes('lap')) return <Monitor className="w-8 h-8 text-blue-500" />;
        if (lower.includes('mob') || lower.includes('phone')) return <Smartphone className="w-8 h-8 text-emerald-500" />;
        if (lower.includes('mouse')) return <Mouse className="w-8 h-8 text-indigo-500" />;
        if (lower.includes('key')) return <Keyboard className="w-8 h-8 text-slate-500" />;
        if (lower.includes('bag')) return <Briefcase className="w-8 h-8 text-amber-700" />;
        if (lower.includes('head') || lower.includes('mic') || lower.includes('audio') || lower.includes('phone')) return <Headphones className="w-8 h-8 text-purple-500" />;
        return <Box className="w-8 h-8 text-orange-500" />;
    };

    const handleExportExcel = async () => {
        const columns = [
            { header: "Category", accessor: "category", width: 15 },
            { header: "Asset Name", accessor: "asset_name", width: 20 },
            { header: "Brand", accessor: "brand", width: 15 },
            { header: "Model", accessor: "model", width: 20 },
            { header: "Approx Value (₹)", accessor: "approx_value", width: 15 },
            { header: "Has Charger", accessor: "has_charger", width: 15 },
            { header: "Assigned To", accessor: "assigned_to_name", width: 25 },
            { header: "Custom Assigned Name", accessor: "custom_assigned_name", width: 25 },
            { header: "Login Username", accessor: "login_username", width: 20 },
            { header: "Login Password", accessor: "login_password", width: 20 }
        ];

        const exportData = filteredAssets.map(asset => ({
            category: asset.category || '-',
            asset_name: asset.asset_name || '-',
            brand: asset.brand || '-',
            model: asset.model || '-',
            approx_value: asset.approx_value || '-',
            has_charger: asset.has_charger ? 'Yes' : 'No',
            assigned_to_name: asset.assigned_to_name || '-',
            custom_assigned_name: asset.custom_assigned_name || '-',
            login_username: asset.login_username || '-',
            login_password: asset.login_password || '-'
        }));

        await exportToExcel("asset-management.xlsx", columns, exportData);
    };

    if (isLoading) {
        return <div className="p-8 text-center text-slate-500">Loading Asset Management...</div>;
    }

    return (
        <div className="p-6 bg-slate-50 min-h-screen">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-black text-slate-800">Asset Management</h1>
                    <p className="text-sm text-slate-500">Manage company laptops, mobiles, and accessories</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={handleExportExcel}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 shadow-lg shadow-emerald-600/20 transition-all"
                    >
                        <Download size={18} /> Export Excel
                    </button>
                    <button
                        onClick={() => handleOpenModal()}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-600/20 transition-all"
                    >
                        <Plus size={18} /> Add Asset
                    </button>
                </div>
            </div>

            {/* Dashboard Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {Object.entries(stats).map(([name, data]) => (
                    <div key={name} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4">
                        <div className="p-3 bg-slate-50 rounded-xl">
                            {getIconForCategory(name)}
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-500">{name}{data.count !== 1 ? 's' : ''}</p>
                            <p className="text-2xl font-black text-slate-800">{data.count}</p>
                            <p className="text-xs font-semibold text-slate-400 mt-1">
                                Total Value: ₹{data.value.toLocaleString('en-IN')}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Data Table Area */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50">
                    <h2 className="font-bold text-slate-700">All Assets</h2>
                    <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                        <select
                            value={categoryFilter}
                            onChange={(e) => {
                                setCategoryFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-600"
                        >
                            {categories.map(cat => (
                                <option key={cat} value={cat}>
                                    {cat === 'all' ? 'All Categories' : cat}
                                </option>
                            ))}
                        </select>
                        <div className="relative flex-1 md:w-64">
                            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                            <input
                                type="text"
                                placeholder="Search assets..."
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-black text-slate-500 tracking-wider">
                                <th className="p-4">Category</th>
                                <th className="p-4">Details (Brand / Model / Name)</th>
                                <th className="p-4">Credentials</th>
                                <th className="p-4">Value (₹)</th>
                                <th className="p-4">Assigned To</th>
                                <th className="p-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="text-sm">
                            {filteredAssets.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="p-8 text-center text-slate-400 font-medium">
                                        No assets found.
                                    </td>
                                </tr>
                            ) : (
                                currentAssets.map(asset => (
                                    <tr key={asset.id} className="hover:bg-slate-50 border-b border-slate-100 transition-colors">
                                        <td className="p-4 font-bold text-slate-700">
                                            <span className="px-2 py-1 bg-slate-100 rounded-md border border-slate-200 text-xs">
                                                {asset.category}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex flex-col">
                                                <div className="flex items-center gap-1.5">
                                                    {asset.brand && <span className="font-bold text-slate-800">{asset.brand} </span>}
                                                    {asset.model && <span className="text-slate-600">{asset.model}</span>}
                                                </div>
                                                {asset.asset_name && !asset.brand && !asset.model && <span className="font-medium text-slate-800">{asset.asset_name}</span>}
                                                {(!asset.brand && !asset.model && !asset.asset_name) && <span className="text-slate-400 italic">N/A</span>}
                                                
                                                {/* Charger Badge */}
                                                {(asset.category === 'Laptop' || asset.category === 'Mobile') && (
                                                    <div className={`mt-1 flex items-center gap-1 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded w-fit ${asset.has_charger ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-50 text-slate-400 border border-slate-100'}`}>
                                                        <Plug size={10} /> {asset.has_charger ? 'With Charger' : 'No Charger'}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            {asset.login_username ? (
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-semibold text-slate-500">U: <span className="text-slate-800">{asset.login_username}</span></span>
                                                    <span className="text-xs font-semibold text-slate-500">P: <span className="text-slate-800">{asset.login_password || '***'}</span></span>
                                                </div>
                                            ) : <span className="text-slate-400 italic">None</span>}
                                        </td>
                                        <td className="p-4 font-bold text-emerald-600">
                                            {asset.approx_value ? `₹${Number(asset.approx_value).toLocaleString('en-IN')}` : '-'}
                                        </td>
                                        <td className="p-4">
                                            {asset.assigned_to_name ? (
                                                <span className="flex items-center gap-2">
                                                    <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                                                        {asset.assigned_to_name.charAt(0)}
                                                    </div>
                                                    <span className="font-semibold text-slate-700">{asset.assigned_to_name}</span>
                                                </span>
                                            ) : asset.custom_assigned_name ? (
                                                <span className="flex items-center gap-2">
                                                    <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center font-bold text-xs">
                                                        {asset.custom_assigned_name.charAt(0)}
                                                    </div>
                                                    <span className="font-semibold text-slate-700">{asset.custom_assigned_name} (Manual)</span>
                                                </span>
                                            ) : (
                                                <span className="text-xs font-semibold text-slate-400 px-2 py-1 bg-slate-100 rounded-md">Unassigned</span>
                                            )}
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-center justify-center gap-3">
                                                <button 
                                                    onClick={() => handleOpenModal(asset)}
                                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                    title="Edit Asset"
                                                >
                                                    <Edit3 size={18} />
                                                </button>
                                                <button 
                                                    onClick={() => fetchHistory(asset)}
                                                    className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                                                    title="View History"
                                                >
                                                    <History size={18} />
                                                </button>
                                                <button 
                                                    onClick={() => handleDelete(asset.id)}
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Delete Asset"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="p-4 bg-white border-t border-slate-200">
                    <Pagination 
                        stats={{ currentPage, totalPages }}
                        onPageChange={handlePageChange}
                        pageSize={itemsPerPage}
                        onPageSizeChange={(val) => {
                            setItemsPerPage(val);
                            setCurrentPage(1);
                        }}
                    />
                </div>
            </div>

            {/* Add / Edit Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white z-10">
                            <h2 className="text-xl font-black text-slate-800">
                                {isEditing ? 'Edit Asset' : 'Add New Asset'}
                            </h2>
                            <button onClick={handleCloseModal} className="text-slate-400 hover:text-red-500 transition-colors">
                                &times;
                            </button>
                        </div>
                        
                        <form onSubmit={handleSave} className="p-6 space-y-6">
                            
                            {/* Category Selection */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase">Asset Category <span className="text-red-500">*</span></label>
                                <select 
                                    value={isAddingNewCategory ? 'new_category' : formData.category}
                                    onChange={(e) => {
                                        if (e.target.value === 'new_category') {
                                            setIsAddingNewCategory(true);
                                            setFormData({...formData, category: 'new_category'});
                                        } else {
                                            setIsAddingNewCategory(false);
                                            setFormData({...formData, category: e.target.value});
                                        }
                                    }}
                                    className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold text-slate-700"
                                >
                                    {allCategories.map(cat => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                    <option value="new_category">+ Add New Category</option>
                                </select>
                            </div>

                            {/* Dynamic New Category Input */}
                            {isAddingNewCategory && (
                                <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                                    <label className="text-xs font-bold text-blue-600 uppercase">New Category Name <span className="text-red-500">*</span></label>
                                    <input 
                                        type="text" 
                                        required
                                        value={newCategoryName}
                                        onChange={(e) => setNewCategoryName(e.target.value)}
                                        placeholder="e.g. Projector, Tablet..."
                                        className="w-full p-3 border border-blue-200 bg-blue-50/50 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold text-slate-700"
                                    />
                                </div>
                            )}

                            {/* Dynamic Fields based on Category */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                                
                                {/* Always show Value and Assigned To */}
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase">Approx. Value (₹)</label>
                                    <input 
                                        type="number" 
                                        value={formData.approx_value}
                                        onChange={(e) => setFormData({...formData, approx_value: e.target.value})}
                                        placeholder="e.g. 45000"
                                        className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold text-slate-700"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase">Assigned To (Staff)</label>
                                    <select 
                                        value={formData.assigned_to}
                                        onChange={(e) => {
                                            setFormData({...formData, assigned_to: e.target.value});
                                            if (e.target.value) setFormData(prev => ({...prev, custom_assigned_name: ''}));
                                        }}
                                        className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold text-slate-700"
                                    >
                                        <option value="">-- Unassigned --</option>
                                        {users.filter(u => Number(u.is_active) === 1 || String(u.id) === String(formData.assigned_to)).map(u => (
                                            <option key={u.id} value={u.id}>{u.name} ({u.role || 'Staff'})</option>
                                        ))}
                                    </select>
                                </div>
                                
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase">Or Custom Assigned Name</label>
                                    <input 
                                        type="text" 
                                        value={formData.custom_assigned_name}
                                        onChange={(e) => {
                                            setFormData({...formData, custom_assigned_name: e.target.value});
                                            if (e.target.value) setFormData(prev => ({...prev, assigned_to: ''}));
                                        }}
                                        placeholder="Enter name manually"
                                        className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold text-slate-700"
                                    />
                                </div>

                                {/* Specific Fields: Laptop / Mobile */}
                                {(formData.category === 'Laptop' || formData.category === 'Mobile' || isAddingNewCategory) && (
                                    <>
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-slate-500 uppercase">Brand</label>
                                            <input 
                                                type="text" 
                                                value={formData.brand}
                                                onChange={(e) => setFormData({...formData, brand: e.target.value})}
                                                placeholder="e.g. Dell, Apple"
                                                className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold text-slate-700"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-slate-500 uppercase">Model</label>
                                            <input 
                                                type="text" 
                                                value={formData.model}
                                                onChange={(e) => setFormData({...formData, model: e.target.value})}
                                                placeholder="e.g. XPS 15, iPhone 14"
                                                className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold text-slate-700"
                                            />
                                        </div>
                                        <div className="space-y-2 flex items-end">
                                            <label 
                                                className={`flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-all w-full ${formData.has_charger ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}
                                            >
                                                <input 
                                                    type="checkbox"
                                                    checked={formData.has_charger}
                                                    onChange={(e) => setFormData({...formData, has_charger: e.target.checked})}
                                                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                                                />
                                                <div className="flex items-center gap-2">
                                                    <Plug size={16} className={formData.has_charger ? 'text-emerald-600' : 'text-slate-400'} />
                                                    <span className={`text-sm font-bold ${formData.has_charger ? 'text-emerald-700' : 'text-slate-500'}`}>
                                                        Include Charger?
                                                    </span>
                                                </div>
                                            </label>
                                        </div>
                                    </>
                                )}

                                {/* Specific Fields: Accessory or Other */}
                                {(formData.category === 'Accessory' || isAddingNewCategory) && (
                                    <div className="space-y-4 md:col-span-2">
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-slate-500 uppercase">Item Name / Accessory Type <span className="text-red-500">*</span></label>
                                            <select 
                                                value={isAddingNewAccessory ? 'new_accessory' : formData.asset_name}
                                                onChange={(e) => {
                                                    if (e.target.value === 'new_accessory') {
                                                        setIsAddingNewAccessory(true);
                                                        setFormData({...formData, asset_name: 'new_accessory'});
                                                    } else {
                                                        setIsAddingNewAccessory(false);
                                                        setFormData({...formData, asset_name: e.target.value});
                                                    }
                                                }}
                                                className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold text-slate-700"
                                            >
                                                <option value="">-- Select Accessory --</option>
                                                {predefinedAccessories.map(acc => (
                                                    <option key={acc} value={acc}>{acc}</option>
                                                ))}
                                                <option value="new_accessory">+ Add Custom Item</option>
                                            </select>
                                        </div>

                                        {isAddingNewAccessory && (
                                            <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                                                <label className="text-xs font-bold text-blue-600 uppercase">Custom Item Name <span className="text-red-500">*</span></label>
                                                <input 
                                                    type="text" 
                                                    required
                                                    value={newAccessoryName}
                                                    onChange={(e) => setNewAccessoryName(e.target.value)}
                                                    placeholder="e.g. Webcam, Docking Station..."
                                                    className="w-full p-3 border border-blue-200 bg-blue-50/50 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold text-slate-700"
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Specific Fields: Laptop Credentials */}
                                {formData.category === 'Laptop' && (
                                    <>
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-slate-500 uppercase">Login Username</label>
                                            <input 
                                                type="text" 
                                                value={formData.login_username}
                                                onChange={(e) => setFormData({...formData, login_username: e.target.value})}
                                                placeholder="System login id"
                                                className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold text-slate-700"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-slate-500 uppercase">Login Password</label>
                                            <input 
                                                type="text" 
                                                value={formData.login_password}
                                                onChange={(e) => setFormData({...formData, login_password: e.target.value})}
                                                placeholder="System password"
                                                className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold text-slate-700"
                                            />
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="pt-6 border-t border-slate-100 flex justify-end gap-3">
                                <button 
                                    type="button" 
                                    onClick={handleCloseModal}
                                    className="px-6 py-3 font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition-all"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    className="px-6 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-600/20 hover:bg-blue-700 transition-all"
                                >
                                    {isEditing ? 'Save Changes' : 'Add Asset'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* History Modal */}
            {isHistoryModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[80vh]">
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-100 text-blue-600 rounded-xl">
                                    <History size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-slate-800">Asset History</h2>
                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                        {selectedAssetForHistory?.brand} {selectedAssetForHistory?.model} {selectedAssetForHistory?.asset_name}
                                    </p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsHistoryModalOpen(false)}
                                className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6">
                            {isHistoryLoading ? (
                                <div className="flex flex-col items-center justify-center py-20 gap-4">
                                    <div className="w-10 h-10 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
                                    <p className="text-sm font-bold text-slate-400">Fetching history logs...</p>
                                </div>
                            ) : assetHistory.length === 0 ? (
                                <div className="text-center py-20">
                                    <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <History size={32} />
                                    </div>
                                    <p className="text-slate-400 font-bold">No history records found for this asset.</p>
                                </div>
                            ) : (
                                <div className="space-y-6 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
                                    {assetHistory.map((log, index) => (
                                        <div key={log.id} className="relative pl-10 group">
                                            <div className={`absolute left-2 top-1.5 w-4 h-4 rounded-full border-2 border-white z-10 transition-transform group-hover:scale-125 ${
                                                log.action_type === 'CREATED' ? 'bg-emerald-500 shadow-lg shadow-emerald-500/30' : 'bg-blue-500 shadow-lg shadow-blue-500/30'
                                            }`} />
                                            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 group-hover:border-blue-200 group-hover:bg-blue-50/30 transition-all">
                                                <div className="flex justify-between items-start mb-2">
                                                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                                                        log.action_type === 'CREATED' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                                                    }`}>
                                                        {log.action_type}
                                                    </span>
                                                    <span className="text-[10px] font-bold text-slate-400">
                                                        {new Date(log.created_at).toLocaleString('en-IN', {
                                                            day: '2-digit', month: 'short', year: 'numeric',
                                                            hour: '2-digit', minute: '2-digit'
                                                        })}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-slate-700 font-semibold mb-2">{log.change_details}</p>
                                                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold">
                                                    <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[10px] text-slate-600">
                                                        {log.user_name?.charAt(0)}
                                                    </div>
                                                    Changed by {log.user_name}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                            <button 
                                onClick={() => setIsHistoryModalOpen(false)}
                                className="px-6 py-2.5 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-900 transition-all shadow-lg shadow-slate-800/20"
                            >
                                Close History
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AssetManagement;
