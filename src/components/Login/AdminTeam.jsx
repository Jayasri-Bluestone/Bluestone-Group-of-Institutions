"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit, Trash2, Search, Image as ImageIcon, Loader2, X, Crop, Save, Users, ArrowUpDown } from 'lucide-react';
import Cropper from 'react-easy-crop';
import toast from 'react-hot-toast';
import { confirmToast } from '../../utils/toastConfirm';
import { API_BASE_URL } from '../../apiConfig';
import { motion, AnimatePresence } from 'framer-motion';
import imageCompression from 'browser-image-compression';

export default function AdminTeam() {
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'alphabetical'

  // Edit/Add Form Modal State
  const [isEditingPerson, setIsEditingPerson] = useState(false);
  const [personForm, setPersonForm] = useState({ id: null, name: '', position: '', image_key: '', image_data: '', bio: '', is_active: 1 });
  
  // Cropper State
  const [personImageToCrop, setPersonImageToCrop] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  useEffect(() => {
    fetchTeam();
  }, []);

  const fetchTeam = async () => {
    try {
      setLoading(true);
      // Fetch ALL members including inactive ones for administrative control
      const res = await fetch(`${API_BASE_URL}/api/our_people?all=true`);
      if (!res.ok) throw new Error("Failed to fetch team data");
      const data = await res.json();
      setTeam(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error("Could not sync team members");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSavePerson = async () => {
    if (!personForm.name || !personForm.position) {
      toast.error("Name and Position are required.");
      return;
    }
    const load = toast.loading(personForm.id ? "Updating team member..." : "Adding team member...");
    try {
      const isCreate = !personForm.id;
      const url = isCreate 
        ? `${API_BASE_URL}/api/admin/our_people` 
        : `${API_BASE_URL}/api/admin/our_people/${personForm.id}`;
      const method = isCreate ? 'POST' : 'PUT';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(personForm)
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");

      toast.success(data.message || "Saved successfully!", { id: load });
      setIsEditingPerson(false);
      setPersonForm({ id: null, name: '', position: '', image_key: '', image_data: '', bio: '', is_active: 1 });
      fetchTeam();
    } catch (err) {
      toast.error(err.message, { id: load });
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await confirmToast("Are you sure you want to delete this team member?");
    if (!confirmed) return;
    const load = toast.loading("Deleting...");
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/our_people/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Team member deleted", { id: load });
      fetchTeam();
    } catch (err) {
      toast.error(err.message, { id: load });
    }
  };

  // Toggle active status endpoint call
  const handleToggleActive = async (person) => {
    const newStatus = person.is_active === 1 ? 0 : 1;
    const confirmed = await confirmToast(`Are you sure you want to ${newStatus === 1 ? 'activate' : 'deactivate'} ${person.name}?`);
    if (!confirmed) return;

    const load = toast.loading(`${newStatus ? 'Activating' : 'Deactivating'} ${person.name}...`);
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/our_people/${person.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...person,
          is_active: newStatus
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");

      toast.success(`${person.name} is now ${newStatus ? 'Active' : 'Inactive'}`, { id: load });
      fetchTeam();
    } catch (err) {
      toast.error(err.message, { id: load });
    }
  };

  const handlePersonImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const options = { maxSizeMB: 0.5, maxWidthOrHeight: 800, useWebWorker: true, fileType: 'image/jpeg' };
      const compressedFile = await imageCompression(file, options);
      const base64String = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(compressedFile);
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
      });
      setPersonImageToCrop({ url: base64String, filename: file.name });
    } catch (err) {
      toast.error("Error processing image");
    }
  };

  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleSavePersonCrop = async () => {
    if (!croppedAreaPixels || !personImageToCrop) return;
    const load = toast.loading("Applying crop...");
    try {
      const image = new Image();
      image.src = personImageToCrop.url;
      await new Promise(r => image.onload = r);

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = croppedAreaPixels.width;
      canvas.height = croppedAreaPixels.height;

      ctx.drawImage(
        image,
        croppedAreaPixels.x, croppedAreaPixels.y,
        croppedAreaPixels.width, croppedAreaPixels.height,
        0, 0,
        croppedAreaPixels.width, croppedAreaPixels.height
      );

      const croppedBase64 = canvas.toDataURL('image/jpeg', 0.8);
      setPersonForm({ ...personForm, image_data: croppedBase64, image_key: personImageToCrop.filename });
      setPersonImageToCrop(null);
      toast.success("Crop applied", { id: load });
    } catch (e) {
      toast.error("Failed to crop", { id: load });
    }
  };

  // Filter and Sort Logic
  const filteredTeam = team
    .filter(member => 
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.position.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'alphabetical') return a.name.localeCompare(b.name);
      return b.id - a.id; // Newest first
    });

  return (
    <div className="p-8 bg-white rounded-3xl shadow-sm border border-gray-100 min-h-[600px]">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-black text-gray-900 tracking-tight flex items-center gap-3">
            <Users className="text-red-600" size={32} />
            Manage Team
          </h2>
          <p className="text-gray-400 text-sm font-medium">Add, update, and toggle active/inactive states for the leadership team</p>
        </div>
        
        <button
          onClick={() => {
            setPersonForm({ id: null, name: '', position: '', image_key: '', image_data: '', bio: '', is_active: 1 });
            setIsEditingPerson(true);
          }}
          className="flex items-center gap-2 bg-red-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-red-700 transition-all active:scale-95 shadow-lg shadow-red-100 cursor-pointer"
        >
          <Plus size={20} /> Add Member
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-8">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="Search by name or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-red-500 font-medium text-sm transition-all"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <ArrowUpDown size={18} className="text-gray-400 hidden md:block" />
          <select 
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full md:w-48 p-3 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-gray-600 text-sm focus:ring-2 focus:ring-red-500 cursor-pointer"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="alphabetical">Sort: Alphabetical</option>
          </select>
        </div>
      </div>

      {/* Table Display */}
      {loading ? (
        <div className="py-40 flex flex-col items-center justify-center">
          <Loader2 className="w-10 h-10 text-red-600 animate-spin mb-4" />
          <p className="text-gray-400 font-medium">Loading Team Directory...</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[2rem] border border-gray-100 shadow-sm bg-white">
          <table className="w-full border-collapse text-left text-sm text-gray-500">
            <thead className="bg-gray-50/75 text-[10px] font-black uppercase text-gray-400 tracking-wider border-b border-gray-100">
              <tr>
                <th scope="col" className="px-6 py-4 font-black">Member Details</th>
                <th scope="col" className="px-6 py-4 font-black">Position / Badge</th>
                <th scope="col" className="px-6 py-4 font-black">Biography</th>
                <th scope="col" className="px-6 py-4 font-black text-center">Active Status</th>
                <th scope="col" className="px-6 py-4 font-black text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100/50">
              <AnimatePresence>
                {filteredTeam.map((person) => (
                  <motion.tr 
                    key={person.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="hover:bg-slate-50/50 transition-colors"
                  >
                    {/* Avatar and Name */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-100 border border-gray-100 flex-shrink-0">
                          <img 
                            src={person.image_data || "https://placehold.co/100x100?text=Member"} 
                            className="w-full h-full object-cover" 
                            alt={person.name}
                            onError={(e) => { e.target.src = "https://placehold.co/100x100?text=Error" }}
                          />
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 leading-tight">{person.name}</p>
                          <p className="text-[10px] text-gray-400 font-bold mt-0.5">ID: #{person.id}</p>
                        </div>
                      </div>
                    </td>

                    {/* Role Badge */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center rounded-xl bg-red-50 px-3 py-1.5 text-xs font-black text-red-600 uppercase tracking-widest">
                        {person.position}
                      </span>
                    </td>

                    {/* Biography */}
                    <td className="px-6 py-4 max-w-xs">
                      <p className="text-gray-600 line-clamp-2 text-xs leading-relaxed italic">
                        "{person.bio || 'No biography written yet.'}"
                      </p>
                    </td>

                    {/* Toggle Slider Switch */}
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(person)}
                          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            person.is_active === 1 ? 'bg-green-500' : 'bg-gray-200'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              person.is_active === 1 ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                        <span className={`text-[10px] font-black uppercase tracking-wider w-12 text-left ${
                          person.is_active === 1 ? 'text-green-600' : 'text-gray-400'
                        }`}>
                          {person.is_active === 1 ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </td>

                    {/* Action Triggers */}
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex justify-end gap-3">
                        <button 
                          onClick={() => { setPersonForm(person); setIsEditingPerson(true); }} 
                          className="p-2 bg-slate-50 hover:bg-blue-50 text-slate-500 hover:text-blue-600 rounded-xl transition-all hover:scale-105 active:scale-95 cursor-pointer border border-gray-100"
                        >
                          <Edit size={16} />
                        </button>
                        <button 
                          onClick={() => handleDelete(person.id)} 
                          className="p-2 bg-slate-50 hover:bg-red-50 text-slate-500 hover:text-red-600 rounded-xl transition-all hover:scale-105 active:scale-95 cursor-pointer border border-gray-100"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>

          {!loading && filteredTeam.length === 0 && (
             <div className="py-24 text-center bg-white">
               <ImageIcon size={48} className="text-gray-300 mx-auto mb-4" />
               <p className="text-gray-400 font-bold">No team members found.</p>
               <p className="text-gray-400 text-xs mt-1">Try clarifying your search query or click "Add Member" to create one.</p>
             </div>
          )}
        </div>
      )}

      {/* EDIT/ADD MODAL */}
      <AnimatePresence>
        {isEditingPerson && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xl flex items-center justify-center p-4">
             <motion.div 
               initial={{ scale: 0.95, opacity: 0 }} 
               animate={{ scale: 1, opacity: 1 }} 
               exit={{ scale: 0.95, opacity: 0 }}
               className="bg-white rounded-[2rem] w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
             >
               <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                 <h3 className="text-xl font-black text-gray-900">{personForm.id ? "Edit Team Member" : "Add Team Member"}</h3>
                 <button onClick={() => setIsEditingPerson(false)} className="p-2 bg-gray-100 hover:bg-red-100 hover:text-red-600 rounded-full transition-all"><X size={20} /></button>
               </div>
               
               <div className="p-6 overflow-y-auto flex-grow flex flex-col gap-5">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                   <div>
                     <label className="text-[10px] font-bold text-gray-400 uppercase ml-2 mb-1 block">Name *</label>
                     <input 
                       type="text" 
                       value={personForm.name} 
                       onChange={(e) => setPersonForm({...personForm, name: e.target.value})} 
                       className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm focus:ring-2 focus:ring-red-500 outline-none font-medium text-gray-800" 
                       placeholder="e.g. John Doe" 
                       required
                     />
                   </div>
                   <div>
                     <label className="text-[10px] font-bold text-gray-400 uppercase ml-2 mb-1 block">Position *</label>
                     <input 
                       type="text" 
                       value={personForm.position} 
                       onChange={(e) => setPersonForm({...personForm, position: e.target.value})} 
                       className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm focus:ring-2 focus:ring-red-500 outline-none font-medium text-gray-800" 
                       placeholder="e.g. Managing Director" 
                       required
                     />
                   </div>
                 </div>

                 <div>
                   <label className="text-[10px] font-bold text-gray-400 uppercase ml-2 mb-1 block">Bio</label>
                   <textarea 
                     rows={4} 
                     value={personForm.bio} 
                     onChange={(e) => setPersonForm({...personForm, bio: e.target.value})} 
                     className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm focus:ring-2 focus:ring-red-500 outline-none resize-none font-medium text-gray-800" 
                     placeholder="Write a brief bio about this leader's achievements and vision..." 
                   />
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-end">
                   <div>
                     <label className="text-[10px] font-bold text-gray-400 uppercase ml-2 mb-1 block">Leadership Photo * (Square aspect recommended)</label>
                     <div className="flex items-center gap-5 mt-2">
                       <div className="w-24 h-24 rounded-2xl bg-gray-100 overflow-hidden flex-shrink-0 border border-gray-200 shadow-inner flex items-center justify-center">
                          {personForm.image_data ? (
                             <img src={personForm.image_data} className="w-full h-full object-cover" alt="Crop preview" />
                          ) : (
                             <ImageIcon className="w-8 h-8 text-gray-300" />
                          )}
                       </div>
                       <div className="flex flex-col gap-2">
                         <label className="flex items-center gap-2 bg-slate-900 text-white px-5 py-3 rounded-xl text-sm font-bold cursor-pointer hover:bg-black transition-all active:scale-95 shadow-md shadow-slate-200">
                           <Plus size={16} /> Choose Photo
                           <input type="file" className="hidden" accept="image/*" onChange={handlePersonImageUpload} />
                         </label>
                         {personForm.image_data && (
                           <button 
                             onClick={() => setPersonForm({...personForm, image_data: ''})}
                             className="text-xs font-bold text-red-600 hover:text-red-700 transition-all text-left cursor-pointer"
                           >
                             Remove Photo
                           </button>
                         )}
                       </div>
                     </div>
                   </div>

                   {/* Modal Active Status Input */}
                   <div className="flex items-center gap-4 bg-gray-50/50 p-4 border border-gray-100 rounded-2xl">
                     <div>
                       <p className="text-xs font-bold text-gray-900">Active Listing Status</p>
                       <p className="text-[10px] text-gray-400 font-bold mt-0.5">Toggle display on website</p>
                     </div>
                     <button
                       type="button"
                       onClick={() => setPersonForm({...personForm, is_active: personForm.is_active === 1 ? 0 : 1})}
                       className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ml-auto ${
                         personForm.is_active === 1 ? 'bg-green-500' : 'bg-gray-200'
                       }`}
                     >
                       <span
                         className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                           personForm.is_active === 1 ? 'translate-x-5' : 'translate-x-0'
                         }`}
                       />
                     </button>
                   </div>
                 </div>
               </div>

               <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-end gap-3 mt-auto">
                  <button onClick={() => setIsEditingPerson(false)} className="px-6 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-all cursor-pointer">Cancel</button>
                  <button onClick={handleSavePerson} className="px-8 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all shadow-md shadow-red-100 active:scale-95 flex items-center gap-2 cursor-pointer">
                    <Save size={18} /> Save Member
                  </button>
               </div>
             </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PHOTO SQUARE CROPPING MODAL */}
      <AnimatePresence>
        {personImageToCrop && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[110] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-6">
            <div className="relative w-full max-w-3xl h-[500px] bg-gray-900 rounded-[3rem] overflow-hidden border border-white/10">
              <Cropper 
                image={personImageToCrop.url} 
                crop={crop} 
                zoom={zoom} 
                aspect={1} 
                onCropChange={setCrop} 
                onZoomChange={setZoom} 
                onCropComplete={onCropComplete} 
              />
            </div>
            <div className="mt-8 flex flex-col items-center gap-6 w-full max-w-xs">
               <input 
                 type="range" 
                 min={1} 
                 max={3} 
                 step={0.1} 
                 value={zoom} 
                 onChange={(e) => setZoom(parseFloat(e.target.value))} 
                 className="w-full accent-red-600 cursor-pointer" 
               />
               <div className="flex gap-4 w-full">
                <button onClick={() => setPersonImageToCrop(null)} className="flex-1 px-6 py-4 bg-white/10 hover:bg-white/20 text-white rounded-2xl font-bold transition-all cursor-pointer"> Cancel </button>
                <button onClick={handleSavePersonCrop} className="flex-1 px-6 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-bold transition-all active:scale-95 cursor-pointer"> Apply Crop </button>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
