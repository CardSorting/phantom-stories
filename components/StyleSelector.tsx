
import React, { useState } from 'react';
import { STYLE_CATEGORIES, getStyleById } from '../data/styles/registry';

interface StyleSelectorProps {
  selectedStyleIds: string[];
  onSelect: (ids: string[]) => void;
}

export const StyleSelector: React.FC<StyleSelectorProps> = ({ selectedStyleIds, onSelect }) => {
  const [activeCategory, setActiveCategory] = useState(STYLE_CATEGORIES[0].id);

  const toggleStyle = (id: string) => {
    if (selectedStyleIds.includes(id)) {
      // Deselect (unless it's the last one, to avoid empty state, or allow empty?)
      // Let's allow empty for a moment but the parent usually defaults.
      // Actually let's enforce at least one.
      if (selectedStyleIds.length > 1) {
        onSelect(selectedStyleIds.filter(s => s !== id));
      }
    } else {
      // Select (Limit to 3)
      if (selectedStyleIds.length < 3) {
        onSelect([...selectedStyleIds, id]);
      } else {
        // Optional: Replace the last one or just do nothing?
        // Let's replace the last one (FIFO-ish behavior or just block).
        // Let's just block/shake or maybe pop the first one?
        // "Shift" behavior: Remove first, add new.
        const [, ...rest] = selectedStyleIds;
        onSelect([...rest, id]);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-stone-700">
          Choose Art Styles <span className="text-stone-400 font-normal ml-1">(Combine up to 3)</span>
        </label>
        
        {selectedStyleIds.length > 0 && (
          <div className="flex gap-2 text-xs flex-wrap">
            {selectedStyleIds.map((id, index) => (
              <span 
                key={id} 
                className={`px-2 py-1 rounded-full flex items-center border ${
                    index === 0 
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' // Primary
                    : 'bg-indigo-50 text-indigo-700 border-indigo-100' // Secondary
                }`}
              >
                {index === 0 && <span className="mr-1 text-[10px] font-bold opacity-75">PRIMARY:</span>}
                {getStyleById(id)?.emoji} {getStyleById(id)?.label}
                <button 
                  onClick={(e) => { e.stopPropagation(); toggleStyle(id); }}
                  className={`ml-1 hover:opacity-100 opacity-60 ${index === 0 ? 'text-white' : 'text-indigo-900'}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Category Tabs */}
      <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-hide">
        {STYLE_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategory(cat.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              activeCategory === cat.id
                ? 'bg-indigo-100 text-indigo-700 border border-indigo-200'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200 border border-transparent'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Style Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {STYLE_CATEGORIES.find(c => c.id === activeCategory)?.styles.map((style) => {
          const isSelected = selectedStyleIds.includes(style.id);
          // Check order index
          const selectionIndex = selectedStyleIds.indexOf(style.id);
          const isPrimary = selectionIndex === 0;
          
          return (
            <button
              key={style.id}
              type="button"
              onClick={() => toggleStyle(style.id)}
              className={`relative flex flex-col items-start p-3 rounded-xl border-2 transition-all text-left group ${
                isSelected
                  ? isPrimary 
                    ? 'border-indigo-600 bg-indigo-50 shadow-md ring-1 ring-indigo-600'
                    : 'border-indigo-300 bg-indigo-50/50 shadow-sm'
                  : 'border-stone-200 bg-white hover:border-indigo-300 hover:shadow-sm'
              }`}
            >
              <span className="text-2xl mb-2">{style.emoji}</span>
              <span className={`font-semibold text-sm ${isSelected ? 'text-indigo-900' : 'text-stone-800'}`}>
                {style.label}
              </span>
              <span className="text-xs text-stone-500 mt-1 line-clamp-2">
                {style.description}
              </span>
              
              {isSelected && (
                <div className={`absolute top-2 right-2 flex items-center justify-center w-6 h-6 text-xs font-bold rounded-full shadow-sm ${
                    isPrimary ? 'bg-indigo-600 text-white' : 'bg-white text-indigo-600 border border-indigo-200'
                }`}>
                  {selectionIndex + 1}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
