import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import ItemCard from '../components/ItemCard';
import { EmptyState } from '../components/StateFeedback';
import { ITEM_CATEGORIES } from '../data/constants';

export default function BrowseItems({
  items,
  onSelectItem,
  onMarkRecovered,
  onDeleteItem,
  onNavigate,
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // all | lost | found
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (query) {
        const haystack = `${item.id} ${item.title} ${item.description} ${item.brand || ''} ${item.location} ${item.color} ${item.category}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [items, search, typeFilter, categoryFilter, statusFilter]);

  const clearFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setStatusFilter('all');
  };

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by item name, brand, report ID, building, or colour..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pr-4 pl-10 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="all">All Categories</option>
            {ITEM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="matched">AI Match Found</option>
            <option value="recovered">Recovered</option>
          </select>
        </div>

        {/* Type Pills */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: `All (${items.length})` },
              {
                id: 'lost',
                label: `Lost (${items.filter((i) => i.type === 'lost').length})`,
              },
              {
                id: 'found',
                label: `Found (${items.filter((i) => i.type === 'found').length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  typeFilter === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {(search ||
            typeFilter !== 'all' ||
            categoryFilter !== 'all' ||
            statusFilter !== 'all') && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {filteredItems.length === 0 ? (
        <EmptyState
          title="No matching items found"
          description="Try clearing your filters or submit a new lost/found report."
          actionLabel={items.length === 0 ? 'Report an Item' : 'Reset Filters'}
          onAction={
            items.length === 0 ? () => onNavigate('report-lost') : clearFilters
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onSelect={onSelectItem}
              onMarkRecovered={onMarkRecovered}
              onDelete={onDeleteItem}
            />
          ))}
        </div>
      )}
    </div>
  );
}
