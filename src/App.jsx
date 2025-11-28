import React, { useState, useEffect, useRef } from 'react'

export default function App() {
  const floors = [5, 4, 3, 2, 1, 0]
  const FLOOR_TRAVEL_TIME = 500
  const DOOR_OPEN_TIME = 1200

  const [currentFloor, setCurrentFloor] = useState(0)
  const [targetFloors, setTargetFloors] = useState([])
  const [direction, setDirection] = useState('idle')
  const [isMoving, setIsMoving] = useState(false)
  const [doorOpen, setDoorOpen] = useState(false)
  const [upCalls, setUpCalls] = useState(new Set())
  const [downCalls, setDownCalls] = useState(new Set())
  
  const intervalRef = useRef(null)
  const doorTimerRef = useRef(null)

  //current position and direction
  const optimizeRoute = (floorsToVisit, currentPos, currentDir) => {
    const unique = [...new Set(floorsToVisit)].filter(f => f !== currentPos)
    if (unique.length === 0) return []
    
    const above = unique.filter(f => f > currentPos).sort((a, b) => a - b)
    const below = unique.filter(f => f < currentPos).sort((a, b) => b - a)
    
    if (currentDir === 'up' || (currentDir === 'idle' && above.length > 0)) {
      return [...above, ...below]
    } else {
      return [...below, ...above]
    }
  }

  const openDoors = () => {
    setDoorOpen(true)
    if (doorTimerRef.current) clearTimeout(doorTimerRef.current)
    doorTimerRef.current = setTimeout(() => {
      setDoorOpen(false)
    }, DOOR_OPEN_TIME)
  }

  //queue
  const addFloor = (floor) => {
    if (floor === currentFloor && !isMoving) {
      openDoors()
      return
    }
    setTargetFloors(prev => {
      const newQueue = [...new Set([...prev, floor])]
      return optimizeRoute(newQueue, currentFloor, direction)
    })
  }

  //outside buttons
  const handleUpCall = (floor) => {
    setUpCalls(prev => new Set([...prev, floor]))
    addFloor(floor)
  }

  const handleDownCall = (floor) => {
    setDownCalls(prev => new Set([...prev, floor]))
    addFloor(floor)
  }

  //inside elevator buttons
  const handleElevatorButton = (floor) => {
    addFloor(floor)
  }

  //elevator loop
  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }

    if (doorOpen || targetFloors.length === 0) {
      if (targetFloors.length === 0) {
        setDirection('idle')
        setIsMoving(false)
      }
      return
    }

    const nextTarget = targetFloors[0]
    
    if (nextTarget === currentFloor) {
      setTargetFloors(prev => prev.slice(1))
      setUpCalls(prev => { const s = new Set(prev); s.delete(currentFloor); return s })
      setDownCalls(prev => { const s = new Set(prev); s.delete(currentFloor); return s })
      setIsMoving(false)
      openDoors()
      return
    }

    const newDir = nextTarget > currentFloor ? 'up' : 'down'
    setDirection(newDir)
    setIsMoving(true)

    intervalRef.current = setTimeout(() => {
      setCurrentFloor(prev => newDir === 'up' ? prev + 1 : prev - 1)
    }, FLOOR_TRAVEL_TIME)

    return () => {
      if (intervalRef.current) clearTimeout(intervalRef.current)
    }
  }, [currentFloor, targetFloors, doorOpen])

  useEffect(() => {
    if (targetFloors.length > 1) {
      setTargetFloors(prev => optimizeRoute(prev, currentFloor, direction))
    }
  }, [targetFloors.length])

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearTimeout(intervalRef.current)
      if (doorTimerRef.current) clearTimeout(doorTimerRef.current)
    }
  }, [])

  return (
    <div className="min-h-screen w-full bg-[#e5e7ee] flex justify-center">
      <div className="w-full max-w-md flex flex-col items-center py-10 px-4">
     
        <h1 className="text-[34px] font-bold italic text-emerald-500 mb-8 tracking-wide">
          Elevator Playground
        </h1>

        
        <div className="flex flex-col gap-3 md:gap-4 justify-between h-[520px]">
          {floors.map((floor) => (
            <div key={floor} className="flex items-center gap-4">
            
              <div className="flex flex-col items-center gap-1 text-slate-600 text-xl">
                <button
                  onClick={() => handleUpCall(floor)}
                  disabled={floor === 5}
                  className={`transition-all duration-200 ${
                    floor === 5 
                      ? 'text-slate-300 cursor-not-allowed' 
                      : upCalls.has(floor)
                        ? 'text-emerald-500 scale-125'
                        : 'text-slate-600 hover:text-emerald-500 hover:scale-110'
                  }`}
                >
                  ▲
                </button>
                <button
                  onClick={() => handleDownCall(floor)}
                  disabled={floor === 0}
                  className={`transition-all duration-200 ${
                    floor === 0 
                      ? 'text-slate-300 cursor-not-allowed' 
                      : downCalls.has(floor)
                        ? 'text-orange-500 scale-125'
                        : 'text-slate-600 hover:text-orange-500 hover:scale-110'
                  }`}
                >
                  ▼
                </button>
              </div>

          
              <div className="relative drop-shadow-lg">
                <div className={`w-20 h-20 md:w-24 md:h-24 rounded-[20px] flex items-center justify-center text-white text-2xl md:text-3xl font-bold transition-all duration-300 ${
                  targetFloors.includes(floor) && currentFloor !== floor
                    ? 'bg-slate-500 ring-2 ring-emerald-400'
                    : 'bg-slate-600'
                }`}>
                  {floor}
                </div>

         
              {currentFloor === floor && (
                <div className={`absolute inset-0 w-20 h-20 md:w-24 md:h-24 rounded-[20px] flex items-center justify-center transition-all duration-300 ${
                  doorOpen 
                    ? 'bg-emerald-300 ring-4 ring-emerald-400' 
                    : 'bg-emerald-400'
                }`}>
                  <span className="text-white text-2xl md:text-3xl font-bold">{floor}</span>
                  
                 
                  <div className="absolute right-2.5 top-3 bottom-3 flex flex-col justify-between">
                    {floors.map((f) => (
                      <button
                        key={f}
                        onClick={(e) => {
                          e.stopPropagation()
                          handleElevatorButton(f)
                        }}
                        className={`w-3 h-3 md:w-3.5 md:h-3.5 rounded-full text-[7px] md:text-[8px] flex items-center justify-center font-black border-[1.5px] transition-all ${
                          f === currentFloor
                            ? 'bg-yellow-300 border-yellow-500 text-slate-900'
                            : targetFloors.includes(f)
                              ? 'bg-yellow-200 border-emerald-500 text-emerald-700'
                              : 'bg-yellow-100 border-yellow-300 text-slate-700'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>

           
                  {doorOpen && (
                    <div className="absolute inset-0 flex justify-center items-center pointer-events-none">
                      <div className="w-px h-16 bg-white animate-pulse"></div>
                    </div>
                  )}
                </div>
              )}
              </div>
            </div>
          ))}
        </div>

  
        {targetFloors.length > 0 && (
          <div className="mt-6 text-sm text-slate-500 bg-white/80 px-4 py-2 rounded-full shadow">
            Queue: {targetFloors.join(' → ')}
          </div>
        )}
      </div>
    </div>
  )
}
