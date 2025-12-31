import { useParams } from 'react-router-dom'

export default function PatientDetail() {
  const { id } = useParams()
  
  // Mock patient data
  const patient = {
    id,
    mrn: 'MRN001',
    firstName: 'John',
    lastName: 'Doe',
    dateOfBirth: '1980-05-15',
    gender: 'Male',
    phone: '(555) 123-4567',
    email: 'john.doe@email.com',
    address: '123 Main St, Birmingham, MI 48009',
    emergencyContact: 'Jane Doe - (555) 987-6543',
    insurance: 'Blue Cross Blue Shield',
    policyNumber: 'BCBS123456'
  }

  const tabs = ['Overview', 'Medical History', 'Medications', 'Lab Results', 'Clinical Notes']
  const activeTab = 'Overview'

  return (
    <div>
      {/* Patient Header */}
      <div className="bg-white shadow-sm rounded-lg mb-6">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="h-16 w-16 rounded-full bg-purple-100 flex items-center justify-center">
                <span className="text-2xl text-purple-600 font-medium">
                  {patient.firstName[0]}{patient.lastName[0]}
                </span>
              </div>
              <div className="ml-4">
                <h3 className="text-xl font-bold text-gray-900">
                  {patient.firstName} {patient.lastName}
                </h3>
                <p className="text-sm text-gray-500">
                  MRN: {patient.mrn} | DOB: {patient.dateOfBirth} | {patient.gender}
                </p>
              </div>
            </div>
            <button className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50">
              Edit Patient
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                tab === activeTab
                  ? 'border-purple-500 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Contact Information */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Contact Information
            </h3>
            <dl className="space-y-3">
              <div>
                <dt className="text-sm font-medium text-gray-500">Phone</dt>
                <dd className="mt-1 text-sm text-gray-900">{patient.phone}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Email</dt>
                <dd className="mt-1 text-sm text-gray-900">{patient.email}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Address</dt>
                <dd className="mt-1 text-sm text-gray-900">{patient.address}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Emergency Contact</dt>
                <dd className="mt-1 text-sm text-gray-900">{patient.emergencyContact}</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Insurance Information */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Insurance Information
            </h3>
            <dl className="space-y-3">
              <div>
                <dt className="text-sm font-medium text-gray-500">Provider</dt>
                <dd className="mt-1 text-sm text-gray-900">{patient.insurance}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Policy Number</dt>
                <dd className="mt-1 text-sm text-gray-900">{patient.policyNumber}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Recent Visits */}
      <div className="bg-white shadow rounded-lg mt-6">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Recent Visits
          </h3>
          <div className="space-y-3">
            {['2024-11-01 - Annual Physical', '2024-08-15 - Follow-up Visit', '2024-05-10 - Sick Visit'].map((visit) => (
              <div key={visit} className="flex items-center justify-between py-2 border-b border-gray-100">
                <span className="text-sm text-gray-600">{visit}</span>
                <button className="text-sm text-purple-600 hover:text-purple-500">
                  View Notes
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}