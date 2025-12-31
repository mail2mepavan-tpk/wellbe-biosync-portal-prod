export default function Dashboard() {
  const stats = [
    { label: 'Total Patients', value: '1,234', change: '+12%', trend: 'up' },
    { label: 'Appointments Today', value: '18', change: '+3', trend: 'up' },
    { label: 'Pending Lab Results', value: '7', change: '-2', trend: 'down' },
    { label: 'Unsigned Notes', value: '4', change: '0', trend: 'neutral' }
  ]

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">EMR Dashboard</h2>
        <p className="mt-1 text-sm text-gray-600">
          Welcome to BeWell Electronic Medical Records
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="bg-white overflow-hidden shadow rounded-lg"
          >
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="rounded-md bg-purple-50 p-3">
                    <div className="h-6 w-6 text-purple-600">📊</div>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      {stat.label}
                    </dt>
                    <dd className="flex items-baseline">
                      <div className="text-2xl font-semibold text-gray-900">
                        {stat.value}
                      </div>
                      <div
                        className={`ml-2 flex items-baseline text-sm font-semibold ${
                          stat.trend === 'up'
                            ? 'text-green-600'
                            : stat.trend === 'down'
                            ? 'text-red-600'
                            : 'text-gray-500'
                        }`}
                      >
                        {stat.change}
                      </div>
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            Recent Activity
          </h3>
          <div className="space-y-3">
            {[
              'New patient registration: John Doe',
              'Lab results received for Jane Smith',
              'Clinical note signed by Dr. Johnson',
              'Appointment scheduled for Mary Wilson'
            ].map((activity, i) => (
              <div key={i} className="flex items-center text-sm">
                <div className="flex-shrink-0 w-2 h-2 bg-purple-400 rounded-full"></div>
                <p className="ml-3 text-gray-600">{activity}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}