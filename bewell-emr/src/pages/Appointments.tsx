export default function Appointments() {
  const appointments = [
    {
      id: '1',
      patientName: 'John Doe',
      provider: 'Dr. Smith',
      time: '9:00 AM',
      type: 'Annual Physical',
      status: 'scheduled'
    },
    {
      id: '2',
      patientName: 'Jane Smith',
      provider: 'Dr. Johnson',
      time: '10:30 AM',
      type: 'Follow-up',
      status: 'checked-in'
    },
    {
      id: '3',
      patientName: 'Mary Wilson',
      provider: 'Dr. Smith',
      time: '2:00 PM',
      type: 'Consultation',
      status: 'scheduled'
    }
  ]

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">Today's Appointments</h2>
        <p className="mt-1 text-sm text-gray-600">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {appointments.map((apt) => (
            <li key={apt.id} className="px-4 py-4 sm:px-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                      <span className="text-gray-600 font-medium">
                        {apt.patientName.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-900">
                      {apt.time} - {apt.patientName}
                    </div>
                    <div className="text-sm text-gray-500">
                      {apt.type} with {apt.provider}
                    </div>
                  </div>
                </div>
                <div className="flex items-center">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    apt.status === 'checked-in' 
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {apt.status}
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