import { Canvas } from '@react-three/fiber'
import { Line, OrbitControls } from '@react-three/drei'
import { useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Maximize } from 'lucide-react'
import { useUiStore } from '../state/uiStore'

const chartColors = {
  light: {
    grid: '#4a0612',
    gridSecondary: '#2a0309',
    cityLow: '#5c0916',
    cityMid: '#8b0a1e',
    cityHigh: '#c8102e',
    gold: '#fbbf24',
    blue: '#fb7185',
    slate: '#2a0309',
    line: '#ff4d6a',
  },
  dark: {
    grid: '#4a0612',
    gridSecondary: '#2a0309',
    cityLow: '#5c0916',
    cityMid: '#8b0a1e',
    cityHigh: '#c8102e',
    gold: '#fbbf24',
    blue: '#fb7185',
    slate: '#2a0309',
    line: '#ff4d6a',
  },
}

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')))
  } catch {
    return false
  }
}

function CityBlocks({ values, onHover, onSelect }) {
  const colors = chartColors[useUiStore((state) => state.theme)]
  return (
    <group rotation={[-0.22, 0.18, 0]}>
      {values.map((value, index) => {
        const x = (index % 26) - 13
        const z = Math.floor(index / 26) - 3
        const height = 0.12 + value.activity * 0.16
        return (
          <mesh
            key={value.week}
            position={[x * 0.42, height / 2, z * 0.48]}
            onClick={(event) => { event.stopPropagation(); onSelect(value) }}
            onPointerOver={(event) => { event.stopPropagation(); onHover(value) }}
            onPointerOut={() => onHover(null)}
          >
            <boxGeometry args={[0.31, height, 0.34]} />
            <meshStandardMaterial color={value.activity > 6 ? colors.cityHigh : value.activity > 4 ? colors.cityMid : colors.cityLow} />
          </mesh>
        )
      })}
      <gridHelper args={[12, 26, colors.grid, colors.gridSecondary]} position={[0, 0, 0]} />
    </group>
  )
}

function SkillNodes({ skills, onSelect }) {
  const colors = chartColors[useUiStore((state) => state.theme)]
  const positions = useMemo(() => skills.map((skill, index) => {
    const angle = (index / skills.length) * Math.PI * 2
    return [Math.cos(angle) * 2.2, Math.sin(angle * 2) * 0.65, Math.sin(angle) * 1.6]
  }), [skills])
  const links = useMemo(() => skills.slice(1).map((_, index) => [positions[index], positions[index + 1]]), [positions, skills])
  return (
    <group>
      {links.map((points, index) => <Line key={`link-${index}`} points={points} color={colors.line} lineWidth={1} transparent opacity={0.75} />)}
      {skills.map((skill, index) => (
        <mesh key={skill.name} position={positions[index]} onClick={() => onSelect(skill)} onPointerOver={(event) => { event.stopPropagation(); document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = 'default' }}>
          <sphereGeometry args={[0.16 + skill.level * 0.16, 24, 24]} />
          <meshStandardMaterial color={skill.state === 'verified' ? colors.cityHigh : skill.state === 'declared' ? colors.gold : colors.blue} />
        </mesh>
      ))}
    </group>
  )
}

function SkylineBlocks() {
  const colors = chartColors[useUiStore((state) => state.theme)]
  const towers = Array.from({ length: 32 }, (_, index) => ({
    x: (index % 8) - 3.5,
    z: Math.floor(index / 8) - 1.5,
    height: 0.5 + ((index * 7) % 9) * 0.18,
  }))
  return (
    <group>
      {towers.map((tower, index) => (
        <mesh key={index} position={[tower.x, tower.height / 2, tower.z]}>
          <boxGeometry args={[0.48, tower.height, 0.48]} />
          <meshStandardMaterial color={index % 4 === 0 ? colors.gold : index % 3 === 0 ? colors.cityHigh : colors.slate} />
        </mesh>
      ))}
      <gridHelper args={[10, 12, colors.grid, colors.gridSecondary]} position={[0, 0, 0]} />
    </group>
  )
}

function MilestoneBlocks({ projects, onHover }) {
  const colors = chartColors[useUiStore((state) => state.theme)]
  const milestones = projects.flatMap((project) => project.milestones.map((milestone) => ({ ...milestone, project: project.name })))
  return (
    <group>
      {milestones.map((milestone, index) => {
        const height = 0.3 + milestone.progress * 0.025
        return (
          <mesh key={milestone.id} position={[(index % 5) - 2, height / 2, Math.floor(index / 5) - 1]} onPointerOver={(event) => { event.stopPropagation(); onHover(milestone) }} onPointerOut={() => onHover(null)}>
            <boxGeometry args={[0.58, height, 0.58]} />
            <meshStandardMaterial color={milestone.progress === 100 ? colors.cityHigh : colors.gold} />
          </mesh>
        )
      })}
      <gridHelper args={[8, 10, colors.grid, colors.gridSecondary]} position={[0, 0, 0]} />
    </group>
  )
}

function RepositoryBlocks({ repositories, values, onHover }) {
  const colors = chartColors[useUiStore((state) => state.theme)]
  return (
    <group>
      {repositories.flatMap((repository, repoIndex) => values.map((week, weekIndex) => {
        const activity = (week.activity + repoIndex * 3 + weekIndex % 4) % 9
        const height = 0.08 + activity * 0.11
        return (
          <mesh key={`${repository.id}-${week.week}`} position={[weekIndex - 12, height / 2, repoIndex - (repositories.length - 1) / 2]} onPointerOver={(event) => { event.stopPropagation(); onHover({ repository: repository.name, week: week.week, activity }) }} onPointerOut={() => onHover(null)}>
            <boxGeometry args={[0.3, height, 0.44]} />
            <meshStandardMaterial color={activity > 6 ? colors.cityHigh : activity > 3 ? colors.cityMid : colors.cityLow} />
          </mesh>
        )
      }))}
      <gridHelper args={[12, 26, colors.grid, colors.gridSecondary]} position={[0, 0, 0]} />
    </group>
  )
}

function ChartControls({ title, mode, onMode, onReset, children, overlay, fallback }) {
  const canRender3d = supportsWebGL()
  const reduceMotion = useReducedMotion()
  const [whyOpen, setWhyOpen] = useState(false)
  const [hintVisible, setHintVisible] = useState(true)
  const [fullscreenError, setFullscreenError] = useState('')
  const controlsRef = useRef(null)
  const canvasRef = useRef(null)
  const setAngle = (angle) => {
    const controls = controlsRef.current
    if (!controls) return
    const positions = {
      Top: [0, 15, 0.01],
      Side: [15, 4, 0],
      Isometric: [8, 8, 12],
    }
    controls.object.position.set(...positions[angle])
    controls.update()
    setHintVisible(false)
  }
  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement === canvasRef.current) await document.exitFullscreen()
      else await canvasRef.current?.requestFullscreen()
      setFullscreenError('')
    } catch (error) {
      setFullscreenError(`Fullscreen is unavailable: ${error.message}`)
    }
  }
  return (
    <section className="p-6 rounded-[14px] bg-white/[0.08] border border-white/20 backdrop-blur-xl shadow-xl text-white font-sans">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4 pb-3 border-b border-white/10">
        <div><h2 className="text-lg font-bold text-white">{title}</h2><p className="text-xs text-white/60">A view of activity, not a measure of effort.</p></div>
        <div className="flex items-center gap-2">
          <button className="text-xs font-semibold text-white/70 hover:text-white px-2.5 py-1 rounded-md hover:bg-white/10 transition-colors" type="button" onClick={() => setWhyOpen((open) => !open)}>What does this show?</button>
          <button className="text-xs font-semibold text-white/70 hover:text-white px-2.5 py-1 rounded-md hover:bg-white/10 transition-colors" type="button" onClick={onReset}>Reset view</button>
          <button className="text-xs font-semibold text-white/70 hover:text-white px-2.5 py-1 rounded-md hover:bg-white/10 transition-colors" type="button" onClick={onMode}>{mode === '3d' ? 'Table view' : '3D view'}</button>
        </div>
      </div>
      {whyOpen && (
        <div className="p-4 mb-4 rounded-xl bg-black/40 border border-white/20 text-xs text-white/80 space-y-2" role="note">
          <strong className="block text-white">What it shows</strong>
          <p>Patterns in data from repositories you selected.</p>
          <strong className="block text-white">How it is calculated</strong>
          <p>Activity signals are grouped by week or project and shown as a visual summary.</p>
          <strong className="block text-white">Limits</strong>
          <p>Data may be incomplete. It does not measure effort, quality, or ability.</p>
        </div>
      )}
      {mode === 'table' ? fallback : canRender3d ? (
        <div className="chart-canvas" ref={canvasRef} aria-label={`${title}, interactive 3D chart. Drag to rotate and scroll to zoom.`} onPointerDown={() => setHintVisible(false)} onWheel={() => setHintVisible(false)}>
          <Canvas camera={{ position: [8, 8, 12], fov: 40 }} dpr={[1, 1.5]}>
            <ambientLight intensity={1.25} />
            <directionalLight position={[5, 9, 4]} intensity={1.5} />
            {children}
            <OrbitControls ref={controlsRef} makeDefault enableDamping={!reduceMotion} />
          </Canvas>
          {overlay}
          {hintVisible && <span className="chart-hint">Drag to rotate · Scroll to zoom</span>}
          <div className="chart-camera-controls" aria-label="Chart camera controls">{['Top', 'Side', 'Isometric'].map((angle) => <button key={angle} className="quiet-button" type="button" onClick={() => setAngle(angle)}>{angle}</button>)}<button className="quiet-button" type="button" onClick={toggleFullscreen} aria-label="Toggle fullscreen chart"><Maximize size={13} />Fullscreen</button></div>
          {fullscreenError && <p className="inline-error" role="alert">{fullscreenError}</p>}
        </div>
      ) : <div className="chart-fallback">{fallback}<p className="muted">3D view is unavailable in this browser. The accessible chart data is shown above.</p></div>}
    </section>
  )
}

export function ContributionCity({ values }) {
  const [mode, setMode] = useState('3d')
  const [resetKey, setResetKey] = useState(0)
  const [active, setActive] = useState(null)
  const [selectedWeek, setSelectedWeek] = useState(null)
  const visibleWeeks = selectedWeek ? values.filter((item) => item.week === selectedWeek) : values.slice(-8)
  const table = (
    <div className="table-scroll">
      {selectedWeek && <button className="filter-chip" onClick={() => setSelectedWeek(null)}>Week {selectedWeek} <span>Clear filter ×</span></button>}
      <table aria-label="Weekly contribution activity"><thead><tr><th>Week</th><th>Activity days</th><th>Activity level</th></tr></thead>
        <tbody>{visibleWeeks.map((item) => <tr key={item.week}><td><button className="table-text-button" onClick={() => setSelectedWeek(item.week)}>{item.week}</button></td><td>{item.activity}</td><td>{item.activity > 6 ? 'Steady' : item.activity > 3 ? 'Some activity' : 'Rest week'}</td></tr>)}</tbody>
      </table>
    </div>
  )
  return (
    <ChartControls title="Contribution city" mode={mode} onMode={() => setMode(mode === '3d' ? 'table' : '3d')} onReset={() => setResetKey((value) => value + 1)} fallback={table} overlay={active && <div className="chart-hover-tip">{active.week} · {active.activity} active days</div>}>
      <CityBlocks key={resetKey} values={values} onHover={setActive} onSelect={(item) => { setSelectedWeek(item.week); setMode('table') }} />
    </ChartControls>
  )
}

export function SkillConstellation({ skills }) {
  const [mode, setMode] = useState('3d')
  const [selected, setSelected] = useState(skills[0])
  const [resetKey, setResetKey] = useState(0)
  const table = (
    <div className="table-scroll">
      <table><thead><tr><th>Skill</th><th>Evidence state</th><th>Evidence</th></tr></thead>
        <tbody>{skills.map((skill) => <tr key={skill.name}><td>{skill.name}</td><td><span className={`tag ${skill.state}`}>{skill.state}</span></td><td>{skill.evidence.join(' · ')}</td></tr>)}</tbody>
      </table>
    </div>
  )
  return (
    <ChartControls title="Skill constellation" mode={mode} onMode={() => setMode(mode === '3d' ? 'table' : '3d')} onReset={() => setResetKey((value) => value + 1)} fallback={table} overlay={<>
      {selected && <div className="skill-tooltip"><strong>{selected.name}</strong><span className={`tag ${selected.state}`}>{selected.state}</span><small>{selected.evidence[0]}</small></div>}
      <div className="chart-legend"><span>● Detected</span><span>◆ Declared</span><span>◉ Mentor verified</span></div>
    </>}>
      <SkillNodes key={resetKey} skills={skills} onSelect={setSelected} />
    </ChartControls>
  )
}

export function DepartmentSkyline() {
  const [mode, setMode] = useState('3d')
  const [resetKey, setResetKey] = useState(0)
  const table = (
    <div className="table-scroll">
      <table><thead><tr><th>Year</th><th>Common technologies</th><th>Project progress</th></tr></thead>
        <tbody><tr><td>Year 1</td><td>Python · HTML · CSS</td><td>Early exploration</td></tr><tr><td>Year 2</td><td>React · JavaScript · SQL</td><td>Building foundations</td></tr><tr><td>Year 3</td><td>TypeScript · Node.js · MongoDB</td><td>Active projects</td></tr><tr><td>Year 4</td><td>Docker · Python · React</td><td>Capstone delivery</td></tr></tbody>
      </table>
    </div>
  )
  return (
    <ChartControls title="Department skyline" mode={mode} onMode={() => setMode(mode === '3d' ? 'table' : '3d')} onReset={() => setResetKey((value) => value + 1)} fallback={table}>
      <SkylineBlocks key={resetKey} />
    </ChartControls>
  )
}

export function MilestoneTowers({ projects }) {
  const [mode, setMode] = useState('3d')
  const [resetKey, setResetKey] = useState(0)
  const [active, setActive] = useState(null)
  const milestones = projects.flatMap((project) => project.milestones.map((milestone) => ({ ...milestone, project: project.name })))
  const table = (
    <div className="table-scroll">
      <table><thead><tr><th>Project</th><th>Milestone</th><th>Progress</th><th>Due</th></tr></thead>
        <tbody>{milestones.map((item) => <tr key={item.id}><td>{item.project}</td><td>{item.title}</td><td>{item.progress}%</td><td>{item.dueDate}</td></tr>)}</tbody>
      </table>
    </div>
  )
  return (
    <ChartControls title="Milestone towers" mode={mode} onMode={() => setMode(mode === '3d' ? 'table' : '3d')} onReset={() => setResetKey((value) => value + 1)} fallback={table} overlay={active && <div className="chart-hover-tip">{active.project} · {active.title} · {active.progress}%</div>}>
      <MilestoneBlocks key={resetKey} projects={projects} onHover={setActive} />
    </ChartControls>
  )
}

export function RepositoryActivitySurface({ repositories, values }) {
  const [mode, setMode] = useState('3d')
  const [resetKey, setResetKey] = useState(0)
  const [active, setActive] = useState(null)
  const table = (
    <div className="table-scroll">
      <table><thead><tr><th>Repository</th><th>Recent activity</th><th>Language</th><th>Visibility</th></tr></thead>
        <tbody>{repositories.map((repository, index) => <tr key={repository.id}><td>{repository.name}</td><td>{values.slice(-6)[(index + 2) % 6].activity} active days</td><td>{repository.language}</td><td>{repository.visibility}</td></tr>)}</tbody>
      </table>
    </div>
  )
  return (
    <ChartControls title="Repository activity surface" mode={mode} onMode={() => setMode(mode === '3d' ? 'table' : '3d')} onReset={() => setResetKey((value) => value + 1)} fallback={table} overlay={active && <div className="chart-hover-tip">{active.repository} · {active.week} · {active.activity} activity</div>}>
      <RepositoryBlocks key={resetKey} repositories={repositories} values={values.slice(-26)} onHover={setActive} />
    </ChartControls>
  )
}

export function TimeMachine({ project }) {
  const [step, setStep] = useState(2)
  const stages = ['Brief', 'First commit', 'Prototype', 'Now']
  return (
    <section className="p-6 rounded-[14px] bg-white/[0.08] border border-white/20 backdrop-blur-xl shadow-xl text-white font-sans">
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/10">
        <div>
          <h2 className="text-base font-bold text-white">Repo Time Machine</h2>
          <p className="text-xs text-white/60">A visual playback of {project?.repository || 'repository'} evolution.</p>
        </div>
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 text-white/80 border border-white/20">Preview</span>
      </div>
      <div className="time-machine-view" aria-live="polite">
        {Array.from({ length: 24 }, (_, index) => <span key={index} className={index < (step + 1) * 6 ? 'visible' : ''} style={{ height: `${18 + ((index * 13 + step * 11) % 74)}%` }} />)}
      </div>
      <label className="range-label" htmlFor="growth-stage">Growth stage <span>{stages[step]}</span></label>
      <input id="growth-stage" type="range" min="0" max="3" value={step} onChange={(event) => setStep(Number(event.target.value))} aria-valuetext={stages[step]} />
    </section>
  )
}

export default function AtlasCharts({ type, ...props }) {
  switch (type) {
    case 'ContributionCity':
      return <ContributionCity {...props} />
    case 'SkillNodes':
      return <SkillNodes {...props} />
    case 'DepartmentSkyline':
      return <DepartmentSkyline {...props} />
    case 'MilestoneTowers':
      return <MilestoneTowers {...props} />
    case 'RepositoryActivitySurface':
      return <RepositoryActivitySurface {...props} />
    case 'TimeMachine':
      return <TimeMachine {...props} />
    default:
      return null
  }
}
