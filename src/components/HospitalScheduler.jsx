import React, { useState, useEffect } from 'react';
import { Calendar, Clock, User, Activity, AlertCircle, CheckCircle, XCircle, Plus, Play, Pause, RotateCcw } from 'lucide-react';

const HospitalScheduler = () => {
  const [patients, setPatients] = useState([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [algorithm, setAlgorithm] = useState('fcfs');
  const [completedPatients, setCompletedPatients] = useState([]);
  const [currentPatient, setCurrentPatient] = useState(null);
  const [waitingQueue, setWaitingQueue] = useState([]);
  const [stats, setStats] = useState({
    avgWaitTime: 0,
    avgTurnaroundTime: 0,
    throughput: 0
  });

  // Scheduling Algorithms
  const schedulePatients = (patientList, algo) => {
    let scheduled = [...patientList];
    
    switch(algo) {
      case 'fcfs': // First Come First Serve
        scheduled.sort((a, b) => a.arrivalTime - b.arrivalTime);
        break;
      case 'sjf': // Shortest Job First (Shortest Treatment Time)
        scheduled.sort((a, b) => {
          if (a.arrivalTime === b.arrivalTime) {
            return a.treatmentTime - b.treatmentTime;
          }
          return a.arrivalTime - b.arrivalTime;
        });
        break;
      case 'priority': // Priority Scheduling (Lower number = Higher priority)
        scheduled.sort((a, b) => {
          if (a.arrivalTime === b.arrivalTime) {
            return a.priority - b.priority;
          }
          return a.arrivalTime - b.arrivalTime;
        });
        break;
      case 'rr': // Round Robin
        scheduled.sort((a, b) => a.arrivalTime - b.arrivalTime);
        break;
      default:
        break;
    }
    
    return scheduled;
  };

  const addPatient = () => {
    const priorities = [1, 2, 3, 4, 5]; // 1=Critical, 5=Routine
    const priorityLabels = ['Critical', 'Urgent', 'Semi-Urgent', 'Standard', 'Routine'];
    const treatments = ['Surgery', 'X-Ray', 'Consultation', 'Lab Test', 'MRI', 'CT Scan'];
    
    const priority = priorities[Math.floor(Math.random() * priorities.length)];
    const newPatient = {
      id: patients.length + 1,
      name: `Patient ${patients.length + 1}`,
      arrivalTime: currentTime,
      treatmentTime: Math.floor(Math.random() * 8) + 2, // 2-10 time units
      priority: priority,
      priorityLabel: priorityLabels[priority - 1],
      treatment: treatments[Math.floor(Math.random() * treatments.length)],
      remainingTime: 0,
      waitTime: 0,
      turnaroundTime: 0,
      startTime: null,
      completionTime: null,
      status: 'waiting'
    };
    
    newPatient.remainingTime = newPatient.treatmentTime;
    setPatients([...patients, newPatient]);
  };

  const reset = () => {
    setPatients([]);
    setCurrentTime(0);
    setIsRunning(false);
    setCompletedPatients([]);
    setCurrentPatient(null);
    setWaitingQueue([]);
    setStats({ avgWaitTime: 0, avgTurnaroundTime: 0, throughput: 0 });
  };

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setCurrentTime(prev => prev + 1);
    }, 500);

    return () => clearInterval(interval);
  }, [isRunning]);

  useEffect(() => {
    if (!isRunning || patients.length === 0) return;

    // Get patients that have arrived
    const arrivedPatients = patients.filter(p => 
      p.arrivalTime <= currentTime && p.status === 'waiting'
    );

    if (arrivedPatients.length > 0 && !currentPatient) {
      const scheduled = schedulePatients(arrivedPatients, algorithm);
      const nextPatient = scheduled[0];
      
      setCurrentPatient({...nextPatient, startTime: currentTime});
      setPatients(patients.map(p => 
        p.id === nextPatient.id ? {...p, status: 'treating', startTime: currentTime} : p
      ));
    }

    if (currentPatient) {
      const timeElapsed = currentTime - currentPatient.startTime;
      
      if (algorithm === 'rr' && timeElapsed > 0 && timeElapsed % 3 === 0 && currentPatient.remainingTime > 0) {
        // Round Robin: Switch after quantum (3 time units)
        const remainingTime = currentPatient.treatmentTime - timeElapsed;
        
        if (remainingTime > 0) {
          setPatients(patients.map(p => 
            p.id === currentPatient.id 
              ? {...p, remainingTime, status: 'waiting'}
              : p
          ));
          setCurrentPatient(null);
        }
      } else if (timeElapsed >= currentPatient.treatmentTime) {
        // Treatment complete
        const completedP = {
          ...currentPatient,
          completionTime: currentTime,
          turnaroundTime: currentTime - currentPatient.arrivalTime,
          waitTime: currentPatient.startTime - currentPatient.arrivalTime,
          status: 'completed'
        };
        
        setCompletedPatients([...completedPatients, completedP]);
        setPatients(patients.filter(p => p.id !== currentPatient.id));
        setCurrentPatient(null);
      }
    }

    // Update waiting queue
    const waiting = patients.filter(p => 
      p.arrivalTime <= currentTime && p.status === 'waiting'
    );
    setWaitingQueue(schedulePatients(waiting, algorithm));

    // Calculate statistics
    if (completedPatients.length > 0) {
      const totalWait = completedPatients.reduce((sum, p) => sum + p.waitTime, 0);
      const totalTurnaround = completedPatients.reduce((sum, p) => sum + p.turnaroundTime, 0);
      
      setStats({
        avgWaitTime: (totalWait / completedPatients.length).toFixed(2),
        avgTurnaroundTime: (totalTurnaround / completedPatients.length).toFixed(2),
        throughput: completedPatients.length
      });
    }
  }, [currentTime, isRunning, patients, algorithm, currentPatient, completedPatients]);

  const getPriorityColor = (priority) => {
    const colors = {
      1: 'bg-red-100 text-red-800 border-red-300',
      2: 'bg-orange-100 text-orange-800 border-orange-300',
      3: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      4: 'bg-blue-100 text-blue-800 border-blue-300',
      5: 'bg-green-100 text-green-800 border-green-300'
    };
    return colors[priority] || colors[5];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Activity className="w-8 h-8 text-indigo-600" />
              <h1 className="text-3xl font-bold text-gray-800">Hospital Patient Scheduling System</h1>
            </div>
            <div className="flex items-center gap-2 text-lg font-semibold text-gray-700">
              <Clock className="w-5 h-5" />
              Time: {currentTime}
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap gap-4 items-center">
            <button
              onClick={addPatient}
              className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition"
            >
              <Plus className="w-4 h-4" />
              Add Patient
            </button>
            
            <button
              onClick={() => setIsRunning(!isRunning)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                isRunning ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-green-600 hover:bg-green-700'
              } text-white`}
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isRunning ? 'Pause' : 'Start'}
            </button>

            <button
              onClick={reset}
              className="flex items-center gap-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>

            <select
              value={algorithm}
              onChange={(e) => setAlgorithm(e.target.value)}
              className="px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500"
            >
              <option value="fcfs">FCFS (First Come First Serve)</option>
              <option value="sjf">SJF (Shortest Job First)</option>
              <option value="priority">Priority Scheduling</option>
              <option value="rr">Round Robin (Quantum=3)</option>
            </select>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-600 mb-1">Avg Wait Time</div>
            <div className="text-2xl font-bold text-indigo-600">{stats.avgWaitTime}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-600 mb-1">Avg Turnaround Time</div>
            <div className="text-2xl font-bold text-green-600">{stats.avgTurnaroundTime}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-600 mb-1">Patients Completed</div>
            <div className="text-2xl font-bold text-blue-600">{stats.throughput}</div>
          </div>
        </div>

        {/* Current Patient */}
        {currentPatient && (
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl shadow-lg p-6 mb-6">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-5 h-5 text-green-600 animate-pulse" />
              <h2 className="text-xl font-bold text-gray-800">Currently Treating</h2>
            </div>
            <div className="bg-white rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <User className="w-6 h-6 text-gray-600" />
                  <span className="font-semibold text-lg">{currentPatient.name}</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getPriorityColor(currentPatient.priority)}`}>
                    {currentPatient.priorityLabel}
                  </span>
                </div>
                <span className="text-sm font-medium text-gray-600">{currentPatient.treatment}</span>
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span>Arrival: {currentPatient.arrivalTime}</span>
                <span>Started: {currentPatient.startTime}</span>
                <span>Duration: {currentPatient.treatmentTime}</span>
                <span className="font-semibold text-green-600">
                  Progress: {currentTime - currentPatient.startTime}/{currentPatient.treatmentTime}
                </span>
              </div>
              <div className="mt-3 bg-gray-200 rounded-full h-3 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-green-500 to-emerald-500 h-full transition-all duration-500"
                  style={{width: `${((currentTime - currentPatient.startTime) / currentPatient.treatmentTime * 100)}%`}}
                />
              </div>
            </div>
          </div>
        )}

        {/* Waiting Queue */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-bold text-gray-800">Waiting Queue ({waitingQueue.length})</h2>
          </div>
          {waitingQueue.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No patients waiting</p>
          ) : (
            <div className="space-y-2">
              {waitingQueue.map((patient, idx) => (
                <div key={patient.id} className="bg-gray-50 rounded-lg p-4 border-l-4 border-yellow-400">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-gray-400">#{idx + 1}</span>
                      <User className="w-5 h-5 text-gray-600" />
                      <span className="font-semibold">{patient.name}</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getPriorityColor(patient.priority)}`}>
                        {patient.priorityLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <span>{patient.treatment}</span>
                      <span>Duration: {patient.treatmentTime}</span>
                      <span>Arrived: {patient.arrivalTime}</span>
                      <span className="text-yellow-600 font-medium">Waiting: {currentTime - patient.arrivalTime}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Completed Patients */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <h2 className="text-xl font-bold text-gray-800">Completed ({completedPatients.length})</h2>
          </div>
          {completedPatients.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No patients completed yet</p>
          ) : (
            <div className="space-y-2">
              {completedPatients.map((patient) => (
                <div key={patient.id} className="bg-green-50 rounded-lg p-4 border-l-4 border-green-400">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span className="font-semibold">{patient.name}</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getPriorityColor(patient.priority)}`}>
                        {patient.priorityLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <span>{patient.treatment}</span>
                      <span>Wait: {patient.waitTime}</span>
                      <span>Treatment: {patient.treatmentTime}</span>
                      <span className="font-semibold text-green-600">Turnaround: {patient.turnaroundTime}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Algorithm Info */}
        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 mt-6">
          <h3 className="font-bold text-indigo-900 mb-2">Current Algorithm: {algorithm.toUpperCase()}</h3>
          <p className="text-sm text-indigo-800">
            {algorithm === 'fcfs' && 'Patients are treated in the order they arrive (First Come First Serve).'}
            {algorithm === 'sjf' && 'Patients with shortest treatment time are prioritized (Shortest Job First).'}
            {algorithm === 'priority' && 'Patients are treated based on medical priority (1=Critical, 5=Routine).'}
            {algorithm === 'rr' && 'Each patient gets a time quantum of 3 units, then moves to back of queue (Round Robin).'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default HospitalScheduler;