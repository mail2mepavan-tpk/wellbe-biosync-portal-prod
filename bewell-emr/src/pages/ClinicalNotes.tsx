export default function ClinicalNotes() {
  const notes = [
    {
      id: '1',
      patientName: 'John Doe',
      provider: 'Dr. Smith',
      date: '2024-11-01',
      type: 'Progress Note',
      status: 'signed'
    },
    {
      id: '2',
      patientName: 'Jane Smith',
      provider: 'Dr. Johnson',
      date: '2024-10-28',
      type: 'SOAP Note',
      status: 'unsigned'
    },
    {
      id: '3',
      patientName: 'Mary Wilson',
      provider: 'Dr. Smith',
      date: '2024-10-15',
      type: 'Consultation',
      status: 'signed'
    }
  ]

  return (
    <div>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Clinical Notes</h2>
          <p className="mt-1 text-sm text-gray-600">
            Recent clinical documentation
          </p>
        </div>
        <button className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500">
          Create New Note
        </button>
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {notes.map((note) => (
            <li key={note.id} className="px-4 py-4 sm:px-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-gray-900">
                    {note.patientName} - {note.type}
                  </div>
                  <div className="text-sm text-gray-500">
                    {note.date} by {note.provider}
                  </div>
                </div>
                <div className="flex items-center">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    note.status === 'signed' 
                      ? 'bg-green-100 text-green-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {note.status}
                  </span>
                  <button className="ml-4 text-purple-600 hover:text-purple-500 text-sm">
                    View
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}