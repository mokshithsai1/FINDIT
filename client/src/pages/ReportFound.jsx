import ItemForm from '../components/ItemForm';

export default function ReportFound({
  onSubmit,
  onNavigateToDashboard,
  onNavigateToBrowse,
}) {
  return (
    <ItemForm
      type="found"
      onSubmit={onSubmit}
      onNavigateToDashboard={onNavigateToDashboard}
      onNavigateToBrowse={onNavigateToBrowse}
    />
  );
}
