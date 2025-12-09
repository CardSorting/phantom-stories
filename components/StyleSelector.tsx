
import React, { useState } from 'react';
import { STYLE_CATEGORIES } from '../data/styles/registry';

interface StyleSelectorProps {
  selectedStyleId: string | undefined;
  onSelect: (id: string) => void;
}

export const StyleSelector: React.FC<StyleSelectorProps> = ({ selectedStyleId, onSelect }) => {
  const [activeCategory, setActiveCategory] = useState(STYLE_CATEGORIES[0].id);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-stone-700">
          Choose Art Style
        </label>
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
          const isSelected = selectedStyleId === style.id;
          return (
            <button
              key={style.id}
              type="button"
              onClick={() => onSelect(style.id)}
              className={`relative flex flex-col items-start p-3 rounded-xl border-2 transition-all text-left group ${
                isSelected
                  ? 'border-indigo-600 bg-indigo-50 shadow-sm'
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
                <div className="absolute top-2 right-2 text-indigo-600">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
