import { useState } from 'react'
import { Link } from 'react-router-dom'

interface Patient {
  id: string
  mrn: string
  name: string
  dateOfBirth: string
  phone: string
  lastVisit: string
}

export default function Patients() {
  const [searchTerm, setSearchTerm] = useState('')
  
  // Mock data
  const patients: Patient[] = [
    {
      id: '1',
      mrn: 'MRN001',
      name: 'John Doe',
      dateOfBirth: '1980-05-15',
      phone: '(555) 123-4567',
      lastVisit: '2024-11-01'
    },
    {
      id: '2', 
      mrn: 'MRN002',
      name: 'Jane Smith',
      dateOfBirth: '1975-08-22',
      phone: '(555) 234-5678',
      lastVisit: '2024-10-28'
    },
    {
      id: '3',
      mrn: 'MRN003',
      name: 'Mary Wilson',
      dateOfBirth: '1990-03-10',
      phone: '(555) 345-6789',
      lastVisit: '2024-10-15'
    }
  ]

  const filteredPatients = patients.filter(patient =>
    patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.mrn.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Patients</h2>
          <p className="mt-1 text-sm text-gray-600">
            Manage patient records and information
          </p>
        </div>
        <button className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500">
          Add New Patient
        </button>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <input
          type="text"
          placeholder="Search patients by name or MRN..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500"
        />
      </div>

      {/* Patients Table */}
      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {filteredPatients.map((patient) => (
            <li key={patient.id}>
              <Link
                to={`/patients/${patient.id}`}
                className="block hover:bg-gray-50 px-4 py-4 sm:px-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center">
                        <span className="text-purple-600 font-medium">
                          {patient.name.split(' ').map(n => n[0]).join('')}
                        </span>
                      </div>
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900">
                        {patient.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        MRN: {patient.mrn} | DOB: {patient.dateOfBirth}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <div className="text-sm text-gray-900">
                      Last visit: {patient.lastVisit}
                    </div>
                    <svg
                      className="ml-2 h-5 w-5 text-gray-400"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}