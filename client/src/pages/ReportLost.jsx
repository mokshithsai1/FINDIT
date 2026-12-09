import ItemForm from '../components/ItemForm';

export default function ReportLost({
  onSubmit,
  onNavigateToDashboard,
  onNavigateToBrowse,
}) {
  return (
    <ItemForm
      type="lost"
      onSubmit={onSubmit}
      onNavigateToDashboard={onNavigateToDashboard}
      onNavigateToBrowse={onNavigateToBrowse}
    />
  );
}
