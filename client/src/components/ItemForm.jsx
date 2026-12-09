import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../data/constants';
import { IMAGE_ACCEPT_ATTR, processImageFile } from '../utils/imageUpload';

function getCurrentTimeString() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function createInitialFormState() {
  return {
    title: '',
    category: ITEM_CATEGORIES[0],
    description: '',
    color: '',
    brand: '',
    location: '',
    date: new Date().toISOString().split('T')[0],
    time: getCurrentTimeString(),
    reporterName: '',
    reporterEmail: '',
    imageUrl: '',
    imageName: '',
    imageSize: '',
  };
}

function generateReportId(type) {
  const prefix = type === 'lost' ? 'RPT-L' : 'RPT-F';
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 6).toUpperCase()
      : Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${rand}`;
}

export default function ItemForm({
  type = 'lost',
  onSubmit,
  onNavigateToDashboard,
  onNavigateToBrowse,
}) {
  const isLost = type === 'lost';
  const fileInputId = `${type}-item-image-input`;
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(createInitialFormState);
  const [fieldErrors, setFieldErrors] = useState({});
  const [imageError, setImageError] = useState('');
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successInfo, setSuccessInfo] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (error) setError('');
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImageError('');
    setError('');
    setIsProcessingImage(true);

    try {
      const processed = await processImageFile(file);
      setForm((prev) => ({
        ...prev,
        imageUrl: processed.dataUrl,
        imageName: processed.name,
        imageSize: processed.sizeLabel,
      }));
    } catch (err) {
      setImageError(err.message);
      setError(err.message);
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleRemoveImage = () => {
    setForm((prev) => ({
      ...prev,
      imageUrl: '',
      imageName: '',
      imageSize: '',
    }));
    setImageError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validateForm = () => {
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Item name is required.';
    if (!form.category.trim()) nextErrors.category = 'Category is required.';
    if (!form.description.trim()) {
      nextErrors.description = 'Description is required.';
    }
    if (!form.color.trim()) nextErrors.color = 'Colour is required.';
    if (!form.location.trim()) {
      nextErrors.location = 'Campus location is required.';
    }
    if (!form.date.trim()) nextErrors.date = 'Date is required.';
    if (!form.time.trim()) nextErrors.time = 'Approximate time is required.';

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessInfo(null);

    if (!validateForm()) {
      setError('Please fill in all required fields highlighted below.');
      return;
    }

    const reportId = generateReportId(type);
    setIsSubmitting(true);

    try {
      const result = await onSubmit({
        id: reportId,
        type,
        title: form.title.trim(),
        category: form.category,
        description: form.description.trim(),
        color: form.color.trim(),
        brand: form.brand.trim(),
        location: form.location.trim(),
        date: form.date,
        time: form.time,
        reporterName: form.reporterName.trim(),
        reporterEmail: form.reporterEmail.trim(),
        imageUrl: form.imageUrl,
      });

      setSuccessInfo({
        id: result?.item?.id || reportId,
        title: form.title.trim(),
        type,
        status: result?.item?.status || 'open',
        newMatchesCount: result?.newMatches?.length || 0,
      });

      setFieldErrors({});
      setForm(createInitialFormState());
    } catch (err) {
      setError(err.message || 'Failed to submit report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = (fieldName) =>
    `w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:ring-2 ${
      fieldErrors[fieldName]
        ? 'border-red-400 bg-red-50/30 focus:border-red-500 focus:ring-red-100'
        : 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-100'
    }`;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-blue-100 pb-4">
          <div>
            <span
              className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                isLost
                  ? 'bg-blue-700 text-white'
                  : 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
              }`}
            >
              {isLost ? 'Lost Item Report' : 'Found Item Report'}
            </span>
            <h2 className="mt-2 text-lg font-bold text-slate-900">
              {isLost
                ? 'Tell us what you lost on campus'
                : 'Log an item you found on campus'}
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-400">
            Fields marked * are required
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successInfo && (
          <div
            role="status"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-900"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold">
                  Report submitted: "{successInfo.title}"
                </p>
                <p className="mt-0.5 text-xs text-emerald-800">
                  Report ID:{' '}
                  <span className="font-mono font-bold">{successInfo.id}</span>{' '}
                  • Status:{' '}
                  <span className="font-semibold capitalize">
                    {successInfo.type} ({successInfo.status})
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-emerald-700">
                  {successInfo.newMatchesCount > 0
                    ? `FindIt AI immediately found ${successInfo.newMatchesCount} potential match(es)!`
                    : 'Saved in localStorage and displayed on the campus dashboard.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onNavigateToDashboard && (
                <button
                  type="button"
                  onClick={onNavigateToDashboard}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  View Dashboard
                </button>
              )}
              {onNavigateToBrowse && (
                <button
                  type="button"
                  onClick={onNavigateToBrowse}
                  className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                >
                  Browse Reports
                </button>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Item Name & Category */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${type}-title`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Item Name *
              </label>
              <input
                id={`${type}-title`}
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder={
                  isLost
                    ? 'e.g., Blue Hydro Flask 32 oz'
                    : 'e.g., Black Dell Laptop Charger'
                }
                className={inputClass('title')}
              />
              {fieldErrors.title && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${type}-category`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Category *
              </label>
              <select
                id={`${type}-category`}
                name="category"
                value={form.category}
                onChange={handleChange}
                className={inputClass('category')}
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {fieldErrors.category && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.category}
                </p>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor={`${type}-description`}
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Description *
            </label>
            <textarea
              id={`${type}-description`}
              name="description"
              rows={3}
              value={form.description}
              onChange={handleChange}
              placeholder="Include stickers, scratches, contents, or distinguishing details..."
              className={inputClass('description')}
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {fieldErrors.description}
              </p>
            )}
          </div>

          {/* Colour, Brand (optional), Campus Location */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor={`${type}-color`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Colour *
              </label>
              <input
                id={`${type}-color`}
                type="text"
                name="color"
                value={form.color}
                onChange={handleChange}
                placeholder="e.g., Blue, Silver, Black"
                className={inputClass('color')}
              />
              {fieldErrors.color && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.color}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${type}-brand`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Brand (Optional)
              </label>
              <input
                id={`${type}-brand`}
                type="text"
                name="brand"
                value={form.brand}
                onChange={handleChange}
                placeholder="e.g., Apple, Hydro Flask, Dell"
                className={inputClass('brand')}
              />
            </div>

            <div>
              <label
                htmlFor={`${type}-location`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Campus Location *
              </label>
              <input
                id={`${type}-location`}
                type="text"
                name="location"
                list="campus-locations"
                value={form.location}
                onChange={handleChange}
                placeholder="Building / Room"
                className={inputClass('location')}
              />
              <datalist id="campus-locations">
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
              {fieldErrors.location && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.location}
                </p>
              )}
            </div>
          </div>

          {/* Date & Approximate Time */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${type}-date`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Date {isLost ? 'Lost' : 'Found'} *
              </label>
              <input
                id={`${type}-date`}
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                className={inputClass('date')}
              />
              {fieldErrors.date && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.date}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${type}-time`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Approximate Time *
              </label>
              <input
                id={`${type}-time`}
                type="time"
                name="time"
                value={form.time}
                onChange={handleChange}
                className={inputClass('time')}
              />
              {fieldErrors.time && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.time}
                </p>
              )}
            </div>
          </div>

          {/* Image Upload & Preview */}
          <div>
            <label
              htmlFor={fileInputId}
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Item Image (Optional — PNG, JPG, JPEG, WEBP up to 5 MB)
            </label>

            {form.imageUrl ? (
              <div className="relative overflow-hidden rounded-2xl border border-blue-200 bg-blue-50/40 p-3">
                <img
                  src={form.imageUrl}
                  alt="Uploaded item preview"
                  className="max-h-56 w-full rounded-xl bg-white object-contain"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600">
                    {form.imageName || 'Uploaded photo'}
                    {form.imageSize ? ` (${form.imageSize})` : ''}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      htmlFor={fileInputId}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Replace Photo
                    </label>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove Photo
                    </button>
                  </div>
                </div>
                <input
                  id={fileInputId}
                  ref={fileInputRef}
                  type="file"
                  accept={IMAGE_ACCEPT_ATTR}
                  onChange={handleImageUpload}
                  className="sr-only"
                />
              </div>
            ) : (
              <div
                className={`rounded-2xl border-2 border-dashed px-5 py-6 text-center transition ${
                  imageError
                    ? 'border-red-300 bg-red-50/40'
                    : 'border-blue-200 bg-blue-50/40 hover:border-blue-400 hover:bg-blue-50'
                }`}
              >
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-blue-600 shadow-xs">
                  {isProcessingImage ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <ImagePlus className="h-5 w-5" />
                  )}
                </div>
                <p className="mt-2 text-sm font-semibold text-blue-700">
                  {isProcessingImage
                    ? 'Preparing image preview...'
                    : 'Upload an item photo'}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Accepted formats: PNG, JPG, JPEG, WEBP (max 5 MB)
                </p>
                <div className="mt-4 flex justify-center">
                  <input
                    id={fileInputId}
                    ref={fileInputRef}
                    type="file"
                    accept={IMAGE_ACCEPT_ATTR}
                    onChange={handleImageUpload}
                    className="block w-full max-w-xs text-xs text-slate-600 file:mr-3 file:cursor-pointer file:rounded-xl file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-blue-700 cursor-pointer"
                  />
                </div>
              </div>
            )}

            {imageError && (
              <p
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{imageError}</span>
              </p>
            )}
          </div>

          {/* Reporter Contact */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${type}-reporterName`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Your Name (Optional)
              </label>
              <input
                id={`${type}-reporterName`}
                type="text"
                name="reporterName"
                value={form.reporterName}
                onChange={handleChange}
                placeholder="e.g., Alex Rivera"
                className={inputClass('reporterName')}
              />
            </div>

            <div>
              <label
                htmlFor={`${type}-reporterEmail`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Campus Email (Optional)
              </label>
              <input
                id={`${type}-reporterEmail`}
                type="email"
                name="reporterEmail"
                value={form.reporterEmail}
                onChange={handleChange}
                placeholder="e.g., alex.r@campus.edu"
                className={inputClass('reporterEmail')}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-200 transition hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSubmitting
                ? 'Submitting & Scanning...'
                : isLost
                ? 'Submit Lost Report'
                : 'Submit Found Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
