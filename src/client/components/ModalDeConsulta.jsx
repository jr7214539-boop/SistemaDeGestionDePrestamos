import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Search, Check, RefreshCw } from 'lucide-react';

export function ModalDeConsulta({
  isOpen,
  onClose,
  title = 'Modal de Consulta',
  data = [],
  columns = [],
  onSelect,
  searchPlaceholder = 'Buscar...',
  isLoading = false,
  onSearchChange,
  idField = 'id'
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
      setSelectedItem(null);
    }
  }, [isOpen]);

  const handleSearch = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    if (onSearchChange) {
      onSearchChange(val);
    }
  };

  const filteredData = onSearchChange 
    ? data 
    : data.filter((item) => {
        if (!searchTerm.trim()) return true;
        const term = searchTerm.toLowerCase();
        return Object.values(item).some(
          val => val !== null && val !== undefined && String(val).toLowerCase().includes(term)
        );
      });

  const handleRowClick = (item) => {
    setSelectedItem(item);
  };

  const handleRowDoubleClick = (item) => {
    setSelectedItem(item);
    onSelect(item);
    onClose();
  };

  const handleConfirmSelect = () => {
    if (selectedItem) {
      onSelect(selectedItem);
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-4xl">
      <div className="nc-consulta-layout flex flex-col space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={handleSearch}
            placeholder={searchPlaceholder}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-white"
            autoFocus
          />
        </div>

        {/* Informative Hint */}
        <div className="flex items-center justify-between text-xs text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
          <span>💡 Consejo: Haga doble clic sobre la fila para seleccionar de inmediato, o un clic y presione "Seleccionar".</span>
          <span>{filteredData.length} registros encontrados</span>
        </div>

        {/* Data Table */}
        <div className="nc-consulta-table overflow-x-auto rounded-xl border border-slate-200 overflow-y-auto">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-48 space-y-2 text-slate-400">
              <RefreshCw className="w-6 h-6 animate-spin text-indigo-500" />
              <span className="text-sm">Cargando registros...</span>
            </div>
          ) : filteredData.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400">
              <p className="text-sm font-medium">No se encontraron resultados.</p>
              <p className="text-xs text-slate-400 mt-1">Intente con otros términos de búsqueda.</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 z-10 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-3 w-10 text-center">#</th>
                  {columns.map((col, idx) => (
                    <th key={idx} className={`py-2.5 px-3 ${col.className || ''}`}>
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredData.map((item, index) => {
                  const isSelected = selectedItem && selectedItem[idField] === item[idField];
                  return (
                    <tr
                      key={item[idField] || index}
                      onClick={() => handleRowClick(item)}
                      onDoubleClick={() => handleRowDoubleClick(item)}
                      className={`cursor-pointer transition-colors duration-150 select-none ${
                        isSelected
                          ? 'bg-indigo-50/80 text-indigo-950 font-medium ring-1 ring-inset ring-indigo-400'
                          : 'hover:bg-slate-50/80 text-slate-700'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center text-xs text-slate-400">
                        {isSelected ? (
                          <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center mx-auto">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        ) : (
                          index + 1
                        )}
                      </td>
                      {columns.map((col, colIdx) => (
                        <td key={colIdx} className={`py-2.5 px-3 ${col.className || ''}`}>
                          {col.render ? col.render(item) : item[col.accessor]}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Modal Actions */}
        <div className="sticky bottom-0 z-10 flex items-center justify-end space-x-3 pt-3 pb-1 border-t border-slate-200/80 bg-white/95 backdrop-blur-md">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!selectedItem}
            onClick={handleConfirmSelect}
            className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all shadow-sm flex items-center space-x-1.5 ${
              selectedItem
                ? 'bg-gradient-to-r from-indigo-600 to-blue-600 hover:-translate-y-0.5 active:translate-y-0 text-white shadow-lg shadow-indigo-600/20 cursor-pointer'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>Seleccionar / Cargar</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
