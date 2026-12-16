import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { dbGet, dbRun } from '../config/database.js';
import { env } from '../config/env.js';

export async function seedIfEmpty() {
  const existingUser = await dbGet('SELECT COUNT(*) AS cnt FROM users');
  if (existingUser && Number(existingUser.cnt) > 0) {
    return false;
  }

  const adminPassHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD || 'Admin@NGNTC2026', 10);
  const trainerPassHash = await bcrypt.hash(process.env.SEED_TRAINER_PASSWORD || 'Trainer@NGNTC2026', 10);
  const studentPassHash = await bcrypt.hash(process.env.SEED_STUDENT_PASSWORD || 'Student@NGNTC2026', 10);

  const defaultAccess = JSON.stringify({
    gpuSandbox: true,
    p4SwitchLab: true,
    videoVault: true,
    examVouchers: true,
    downloadVault: true,
  });

  const restrictedAccess = JSON.stringify({
    gpuSandbox: false,
    p4SwitchLab: true,
    videoVault: true,
    examVouchers: false,
    downloadVault: true,
  });

  const overdueAccess = JSON.stringify({
    gpuSandbox: false,
    p4SwitchLab: false,
    videoVault: true,
    examVouchers: false,
    downloadVault: false,
  });

  const studentSkills = JSON.stringify([
    { name: '5G/6G Core Networks', score: 88, color: 'bg-cyan-500' },
    { name: 'AI & Neural Architectures', score: 82, color: 'bg-purple-500' },
    { name: 'Kubernetes & Cloud Systems', score: 91, color: 'bg-emerald-500' },
    { name: 'Zero-Trust Cybersecurity', score: 95, color: 'bg-rose-500' },
    { name: 'High-Performance Go/Rust', score: 76, color: 'bg-amber-500' },
  ]);

  // 1. Seed Users (Admin, Trainers, Students)
  const users = [
    {
      id: 'ADM-001-EXEC',
      name: 'Marcus Sterling',
      username: 'admin',
      email: 'admin@ngntc.edu',
      password_hash: adminPassHash,
      role: 'admin',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=250',
      headline: 'Academy Chancellor & Director of Operations',
      title: 'Academy Chancellor & Director of Operations',
      department: 'Executive Operations & Governance',
      security_level: 'Level-5 Master Superadmin',
      access_options: defaultAccess,
      skills: '[]',
      profile_meta: JSON.stringify({ securityClearance: 'Level-5 Master Superadmin' }),
    },
    {
      id: 'TRN-5012-FAC',
      name: 'Dr. Elena Rostova',
      username: 'elena.rostova',
      email: 'elena.rostova@faculty.ngntc.edu',
      password_hash: trainerPassHash,
      role: 'trainer',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=300',
      headline: 'Principal AI Research Scientist & Distinguished Faculty Lead',
      title: 'Principal AI Research Scientist & Distinguished Faculty Lead',
      department: 'Autonomous Systems & Network Intelligence',
      bio: 'Former DeepMind AI Systems Fellow and MIT LIDS researcher with 12+ years pioneering reinforcement learning for autonomous packet fabrics and terabit network telemetry.',
      credentials: 'Ph.D. MIT CSAIL, CCIE #49284, CKS, AWS SA Pro',
      access_options: defaultAccess,
      skills: '[]',
      profile_meta: JSON.stringify({
        rating: 4.96,
        totalStudentsTrained: 18450,
        activeBatches: 3,
        assignedCourses: ['AI-301', 'SYS-501'],
        credentialList: [
          { title: 'Ph.D. in Computer Science & Artificial Intelligence', org: 'MIT CSAIL', year: '2018' },
          { title: 'Cisco Certified Internetwork Expert (CCIE #49284)', org: 'Cisco Systems', year: '2020' },
          { title: 'Certified Kubernetes Security Specialist (CKS)', org: 'CNCF / Linux Foundation', year: '2022' },
          { title: 'AWS Certified Solutions Architect – Professional', org: 'Amazon Web Services', year: '2024' },
        ],
        specializations: [
          'Autonomous Reinforcement Learning (PPO, DDPG)',
          'P4 Data Plane Programmability',
          'High-Throughput eBPF/XDP Kernel Bypass',
          'Large Language Model AIOps Telemetry',
          'Zero-Trust SDN Control Planes',
        ],
        publishedTracks: [
          'AI-301: Enterprise AI & Autonomous Network Intelligence',
          'SYS-501: Hyper-Scale Cloud Systems & Kubernetes Engineering',
        ],
      }),
    },
    {
      id: 'TRN-5013-FAC',
      name: 'Engr. Marcus Vance',
      username: 'marcus.vance',
      email: 'marcus.vance@faculty.ngntc.edu',
      password_hash: trainerPassHash,
      role: 'trainer',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      title: 'Chief Network Architect, CCIE #49284 & 3GPP Delegate',
      department: 'Next-Gen Optical & 5G/6G Networks',
      credentials: 'CCIE #49284, 3GPP Delegate',
      access_options: defaultAccess,
      skills: '[]',
      profile_meta: JSON.stringify({ rating: 4.95, totalStudentsTrained: 22800, assignedCourses: ['NET-401'] }),
    },
    {
      id: 'TRN-5014-FAC',
      name: 'Sarah Jenkins',
      username: 'sarah.jenkins',
      email: 'sarah.jenkins@faculty.ngntc.edu',
      password_hash: trainerPassHash,
      role: 'trainer',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=200',
      title: 'Staff Infrastructure Engineer, CNCF Ambassador',
      department: 'Cloud Engineering & Distributed K8s',
      credentials: 'CNCF Ambassador, Staff SRE',
      access_options: defaultAccess,
      skills: '[]',
      profile_meta: JSON.stringify({ rating: 4.88, totalStudentsTrained: 18400, assignedCourses: ['SYS-501'] }),
    },
    {
      id: 'TRN-5015-FAC',
      name: 'Dmitri Volkov',
      username: 'dmitri.volkov',
      email: 'dmitri.volkov@faculty.ngntc.edu',
      password_hash: trainerPassHash,
      role: 'trainer',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
      title: 'Principal Threat Hunter',
      department: 'Offensive Cyber Warfare & Zero-Trust',
      credentials: 'OSCP, Principal Threat Hunter',
      access_options: defaultAccess,
      skills: '[]',
      profile_meta: JSON.stringify({ rating: 4.97, totalStudentsTrained: 16900, assignedCourses: ['SEC-601'] }),
    },
    {
      id: 'NGN-9842-SEC',
      name: 'Alex Rahman',
      username: 'alex.rahman',
      email: 'alex.rahman@enterprise.ngntc.edu',
      password_hash: studentPassHash,
      role: 'student',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
      headline: 'Senior Systems & Network Engineer Trainee',
      assigned_batch: 'Cohort Alpha',
      enrolled_track: 'AI-301: Enterprise AI & Autonomous Network Intelligence',
      overall_progress: 78,
      credits_earned: 48,
      certificates_earned: 3,
      access_options: defaultAccess,
      skills: studentSkills,
      profile_meta: JSON.stringify({
        enrolledDate: '2026-02-15',
        certificationsEarned: ['5G Core Specialist', 'Reinforcement Learning Ops'],
        courseCompleted: true,
      }),
    },
    {
      id: 'NGN-9843-SEC',
      name: 'Tariq Mansoor',
      email: 'tariq.m@globaltelecom.com',
      password_hash: studentPassHash,
      role: 'student',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      headline: 'Telecom Core Architect Trainee',
      assigned_batch: 'Cohort Alpha',
      enrolled_track: 'NET-401: Next-Gen Software-Defined Networking & 5G/6G Core',
      overall_progress: 92,
      credits_earned: 36,
      certificates_earned: 1,
      access_options: restrictedAccess,
      skills: studentSkills,
      profile_meta: JSON.stringify({
        enrolledDate: '2026-03-01',
        certificationsEarned: ['SDN Architect'],
        courseCompleted: false,
      }),
    },
    {
      id: 'NGN-9844-SEC',
      name: 'Chloe Vane',
      email: 'chloe.vane@cloudsec.io',
      password_hash: studentPassHash,
      role: 'student',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200',
      headline: 'Cloud Security Analyst Trainee',
      assigned_batch: 'Cohort Beta',
      enrolled_track: 'SEC-601: Offensive Cyber Defense & Zero-Trust Architecture',
      overall_progress: 65,
      credits_earned: 24,
      certificates_earned: 0,
      access_options: overdueAccess,
      skills: studentSkills,
      profile_meta: JSON.stringify({
        enrolledDate: '2026-03-10',
        certificationsEarned: [],
        courseCompleted: false,
      }),
    },
    {
      id: 'NGN-9845-SEC',
      name: "Liam O'Connor",
      email: 'liam.oc@infra-systems.net',
      password_hash: studentPassHash,
      role: 'student',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
      headline: 'Kubernetes Platform Engineer',
      assigned_batch: 'Cohort Alpha',
      enrolled_track: 'SYS-501: Hyper-Scale Cloud Systems & Kubernetes Engineering',
      overall_progress: 84,
      credits_earned: 42,
      certificates_earned: 2,
      access_options: defaultAccess,
      skills: studentSkills,
      profile_meta: JSON.stringify({
        enrolledDate: '2026-03-12',
        certificationsEarned: ['Cloud Fabric Architect', 'CKS Specialist'],
        courseCompleted: true,
      }),
    },
    {
      id: 'NGN-9846-GGL',
      name: 'Shuvo Sarker',
      email: 'shuvosarker2020@gmail.com',
      password_hash: studentPassHash,
      role: 'student',
      auth_provider: 'Google (Gmail)',
      avatar: 'https://ui-avatars.com/api/?name=Shuvo+Sarker&background=0284c7&color=fff&size=200',
      headline: 'AI & Networking Engineer Trainee',
      assigned_batch: 'Cohort Alpha (Google Cohort)',
      enrolled_track: 'AI-301: Enterprise AI & Autonomous Network Intelligence',
      overall_progress: 45,
      credits_earned: 18,
      certificates_earned: 0,
      access_options: defaultAccess,
      skills: studentSkills,
      profile_meta: JSON.stringify({
        enrolledDate: '2026-10-30',
        certificationsEarned: [],
        courseCompleted: false,
      }),
    },
  ];

  for (const u of users) {
    const derivedUsername = u.username || u.email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '');
    await dbRun(
      `INSERT INTO users (
        id, name, username, email, password_hash, role, avatar, headline, title, department, bio,
        credentials, auth_provider, security_level, assigned_batch, enrolled_track,
        overall_progress, credits_earned, certificates_earned, access_options, skills, profile_meta
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        u.id, u.name, derivedUsername, u.email, u.password_hash, u.role, u.avatar,
        u.headline || null, u.title || null, u.department || null, u.bio || null,
        u.credentials || null, u.auth_provider || 'local',
        u.security_level || 'Level-3 Zero Trust Verified',
        u.assigned_batch || 'Cohort Alpha',
        u.enrolled_track || 'AI-301: Enterprise AI & Autonomous Network Intelligence',
        u.overall_progress || 0, u.credits_earned || 0, u.certificates_earned || 0,
        u.access_options, u.skills, u.profile_meta,
      ]
    );
  }

  // 2. Seed Courses
  const courses = [
    {
      id: 'ngn-ai-301',
      code: 'AI-301',
      title: 'Enterprise AI & Autonomous Network Intelligence',
      track: 'Artificial Intelligence',
      badge: 'Hot Track',
      level: 'Advanced',
      duration: '14 Weeks (84 Hours)',
      instructor: 'Dr. Elena Rostova',
      instructor_title: 'Principal AI Research Scientist, MIT / ex-DeepMind',
      instructor_avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200',
      rating: 4.9,
      enrolled_count: 14200,
      price: '$850',
      thumbnail: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=600',
      description: 'Master autonomous reinforcement learning algorithms, predictive network telemetry with LLMs, and real-time inference optimization for terabit networks.',
      syllabus: JSON.stringify([
        { week: 'Week 1 - 2', title: 'Deep Reinforcement Learning for Network Routing', topics: ['Markov Decision Processes in Packet Switching', 'Q-Learning & PPO for Congestion Control', 'Hands-on PyTorch Flow Simulation'] },
        { week: 'Week 3 - 5', title: 'LLMs & Agentic AIOps Infrastructure', topics: ['Autonomous Network Self-Healing Agents', 'Vector Embeddings for Syslog Root Cause Analysis', 'Fine-tuning Small Models on Telemetry Data'] },
        { week: 'Week 6 - 9', title: 'Edge AI Acceleration & TensorRT Deployment', topics: ['FPGA & GPU acceleration at Network Edges', 'ONNX Runtime with C++ Pipeline', 'Quantization & Low-Latency Inferencing (<1ms)'] },
        { week: 'Week 10 - 14', title: 'Capstone: Autonomous BGP Anomaly Detection Engine', topics: ['Real-time Kafka streaming', 'Distributed Transformer Inference', 'Production Deployment on Kubernetes'] },
      ]),
    },
    {
      id: 'ngn-net-401',
      code: 'NET-401',
      title: 'Next-Gen Software-Defined Networking & 5G/6G Core',
      track: 'Networking',
      badge: 'Flagship',
      level: 'Expert',
      duration: '16 Weeks (96 Hours)',
      instructor: 'Engr. Marcus Vance',
      instructor_title: 'Chief Network Architect, CCIE #49284 & 3GPP Delegate',
      instructor_avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      rating: 4.95,
      enrolled_count: 22800,
      price: '$920',
      thumbnail: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&q=80&w=600',
      description: 'Deep dive into OpenFlow, P4 programmable data planes, 5G Standalone (SA) core architecture, eBPF packet processing, and optical DWDM networks.',
      syllabus: JSON.stringify([
        { week: 'Week 1 - 3', title: 'P4 Language & Programmable Switches', topics: ['V1Model & PSA architecture', 'Custom Header parsing and VXLAN encapsulation', 'Hardware switch emulation with BMv2'] },
        { week: 'Week 4 - 7', title: '5G SA Core & Network Slicing', topics: ['AMF, SMF, UPF microservices', 'SBA (Service Based Architecture) over HTTP/2', 'Dynamic Network Slicing with QoS guarantees'] },
        { week: 'Week 8 - 11', title: 'Kernel Bypassing with DPDK & eBPF/XDP', topics: ['Zero-copy memory ring buffers', 'High-throughput 100Gbps line-rate filtering', 'Linux Kernel XDP drivers'] },
        { week: 'Week 12 - 16', title: 'Terabit Cloud Data Center Fabric Engineering', topics: ['EVPN-VXLAN spines & leaves', 'SRv6 (Segment Routing over IPv6)', 'High-Availability BFD Failover'] },
      ]),
    },
    {
      id: 'ngn-sys-501',
      code: 'SYS-501',
      title: 'Hyper-Scale Cloud Systems & Kubernetes Engineering',
      track: 'Systems & Cloud',
      badge: 'Popular',
      level: 'Advanced',
      duration: '12 Weeks (72 Hours)',
      instructor: 'Sarah Jenkins',
      instructor_title: 'Staff Infrastructure Engineer, CNCF Ambassador',
      instructor_avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=200',
      rating: 4.88,
      enrolled_count: 18400,
      price: '$790',
      thumbnail: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&q=80&w=600',
      description: 'Architect distributed systems scaling to millions of concurrent requests. Master K8s internals, etcd clustering, service mesh (Istio), and chaos engineering.',
      syllabus: JSON.stringify([
        { week: 'Week 1 - 3', title: 'Kubernetes Control Plane Deep Dive', topics: ['API Server Raft consensus with etcd', 'Custom Resource Definitions (CRDs) & Operators', 'Scheduler algorithms & Affinity rules'] },
        { week: 'Week 4 - 6', title: 'Service Mesh Architecture & Envoy Proxy', topics: ['mTLS Zero-Trust communication', 'Traffic splitting & Canary rollouts', 'Distributed Tracing with OpenTelemetry & Jaeger'] },
        { week: 'Week 7 - 9', title: 'High-Volume Storage & Distributed Databases', topics: ['Ceph Rook storage operator', 'PostgreSQL read-replica sharding with Citus', 'Redis Cluster master-replica failover'] },
        { week: 'Week 10 - 12', title: 'Site Reliability & 1M User Load Simulation', topics: ['Locust & k6 load testing', 'Prometheus alerts & Grafana dashboards', 'Automated self-healing pipelines'] },
      ]),
    },
    {
      id: 'ngn-sec-601',
      code: 'SEC-601',
      title: 'Offensive Cyber Defense & Zero-Trust Architecture',
      track: 'Cybersecurity',
      badge: 'Critical',
      level: 'Expert',
      duration: '14 Weeks (84 Hours)',
      instructor: 'Dmitri Volkov',
      instructor_title: 'Former Cyber Warfare Consultant & Principal Threat Hunter',
      instructor_avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
      rating: 4.97,
      enrolled_count: 16900,
      price: '$890',
      thumbnail: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&q=80&w=600',
      description: 'Military-grade network defense, memory exploit analysis, cryptanalysis, zero-trust perimeter enforcement, and anti-data-exfiltration containment.',
      syllabus: JSON.stringify([
        { week: 'Week 1 - 3', title: 'Data Exfiltration Channels & Mitigation', topics: ['DNS Tunneling & ICMP covert channels', 'Encrypted SNI & TLS 1.3 Inspection', 'Dynamic watermark steganography'] },
        { week: 'Week 4 - 7', title: 'Zero-Trust Network Access (ZTNA)', topics: ['BeyondCorp model implementation', 'Continuous adaptive risk authentication', 'Software-Defined Perimeters (SDP)'] },
        { week: 'Week 8 - 11', title: 'Threat Hunting & SIEM/SOAR Automation', topics: ['Wazuh & Elastic Security', 'Automated playbooks for IP quarantine', 'Memory forensics with Volatility'] },
        { week: 'Week 12 - 14', title: 'Red Team vs Blue Team War Games', topics: ['Simulated enterprise breach scenario', 'Incident Response under pressure', 'Post-mortem forensic report generation'] },
      ]),
    },
  ];

  for (const c of courses) {
    await dbRun(
      `INSERT INTO courses (id, code, title, track, badge, level, duration, instructor, instructor_title, instructor_avatar, rating, enrolled_count, price, thumbnail, description, syllabus)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [c.id, c.code, c.title, c.track, c.badge, c.level, c.duration, c.instructor, c.instructor_title, c.instructor_avatar, c.rating, c.enrolled_count, c.price, c.thumbnail, c.description, c.syllabus]
    );
  }

  // Enroll default student Alex Rahman
  const alexProgress = { 'ngn-ai-301': 74, 'ngn-net-401': 92, 'ngn-sys-501': 60, 'ngn-sec-601': 85 };
  for (const [courseId, progress] of Object.entries(alexProgress)) {
    await dbRun(
      `INSERT INTO enrollments (id, user_id, course_id, progress, cohort) VALUES (?, ?, ?, ?, ?)`,
      [`enr-alex-${courseId}`, 'NGN-9842-SEC', courseId, progress, 'Cohort Alpha']
    );
  }

  // 3. Seed Assigned Resources
  const resources = [
    ['res-1', 'AI-301 Dedicated Cloud Sandbox (GPU Node 8x A100)', 'Lab Sandbox', 'Active (24/7 Available)', 'https://labs.ngntc.internal/sandbox/ai-301', '2026-12-31', 'Assigned Lab', 'gpuSandbox'],
    ['res-2', 'P4 Programmable Switch BMv2 Virtual Appliance', 'Virtual Appliance', 'Ready to Launch', 'ssh://student@switch-p4.labs.ngntc.internal', '2026-12-31', 'Hardware Emulation', 'p4SwitchLab'],
    ['res-3', 'Proprietary 5G Core Standalone Architecture Manual', 'Document', 'Unlocked', '/vault/doc-1', 'Permanent Access', 'Encrypted PDF', 'downloadVault'],
    ['res-4', 'Proctored NGN-CNA Certification Exam Voucher', 'Exam Voucher', '2 Attempts Remaining', '/exams/exam-net-cert', '2026-12-31', 'Official Exam', 'examVouchers'],
  ];
  for (const r of resources) {
    await dbRun(
      `INSERT INTO assigned_resources (id, title, type, status, access_url, expiry, badge, permission_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      r
    );
  }

  // 4. Seed Live Sessions & Chat
  const sessions = [
    ['sess-101', 'ngn-ai-301', 'Live Lab: Real-time LLM Telemetry Stream Ingestion with Kafka & Rust', 'Dr. Elena Rostova', 'TRN-5012-FAC', 'Today', '20:00 - 22:00 GMT+6', 'Live in 45m', true, 'jitsi', 'Jitsi Meet (Free Open Source)', 'https://meet.jit.si/NGNTC-AI-301-KafkaRust-Lab', 'NGNTC-2026', 480],
    ['sess-102', 'ngn-net-401', 'Workshop: Building eBPF Packet Sniffers for 100Gbps Fabrics', 'Engr. Marcus Vance', 'TRN-5013-FAC', 'Tomorrow', '19:00 - 21:30 GMT+6', 'Scheduled', false, 'gmeet', 'Google Meet', 'https://meet.google.com/ngn-ebpf-fabric', 'No passcode required', 620],
    ['sess-103', 'ngn-sys-501', 'Deep Dive: Mitigating Split-Brain in Distributed etcd Clusters', 'Sarah Jenkins', 'TRN-5014-FAC', 'Saturday', '15:00 - 17:30 GMT+6', 'Scheduled', false, 'teams', 'Microsoft Teams', 'https://teams.microsoft.com/l/meetup-join/ngntc-etcd-splitbrain', '894 219', 512],
  ];
  for (const s of sessions) {
    await dbRun(
      `INSERT INTO live_sessions (id, course_id, title, instructor, instructor_id, session_date, session_time, status, is_live_now, platform, platform_name, meeting_url, passcode, attendees_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      s
    );
  }

  const chats = [
    ['msg-1', 'sess-101', 'TRN-5012-FAC', 'Dr. Elena Rostova', 'Instructor', 'Welcome everyone! Today we are benchmarking PPO reinforcement learning on Kafka live packet queues.'],
    ['msg-2', 'sess-101', 'TRN-5013-FAC', 'Marcus CCIE', 'Teaching Assistant', 'Please download the telemetry pipeline guide from the Documents Vault before running the Rust consumer.'],
    ['msg-3', 'sess-101', 'NGN-9842-SEC', 'David Chen', 'Student', 'Dr. Elena, will inference latency stay sub-1ms under 50Gbps packet blast?'],
    ['msg-4', 'sess-101', 'TRN-5012-FAC', 'Dr. Elena Rostova', 'Instructor', 'Yes! Because we compile the policy net with TensorRT FP16 quantization directly on the SmartNIC FPGA.'],
  ];
  for (const m of chats) {
    await dbRun(
      `INSERT INTO chat_messages (id, session_id, sender_id, sender_name, sender_role, message_text) VALUES (?, ?, ?, ?, ?, ?)`,
      m
    );
  }

  // 5. Seed Video Lectures
  const videos = [
    [
      'vid-1', 'Module 4.2: Writing Custom P4 Match-Action Tables for VXLAN', 'Next-Gen Software-Defined Networking & 5G/6G Core',
      '48:15', '4K 60FPS (HLS Adaptive Stream)', 'Yesterday', 3410,
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&q=80&w=600',
      JSON.stringify([
        { time: '00:00', seconds: 0, title: 'Introduction & Packet Pipeline' },
        { time: '00:25', seconds: 25, title: 'V1Model Ingress Parsing Architecture' },
        { time: '01:10', seconds: 70, title: 'Defining Match-Action Keys in P4' },
        { time: '02:00', seconds: 120, title: 'Hardware Table Compilation Benchmark' },
      ]),
    ],
    [
      'vid-2', 'Module 2.4: Training Deep Q-Networks for Dynamic BGP Path Routing', 'Enterprise AI & Autonomous Network Intelligence',
      '52:40', '1080p 60FPS', '3 days ago', 4890,
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=600',
      JSON.stringify([
        { time: '00:00', seconds: 0, title: 'Problem Formulation: Asymmetric Route Failures' },
        { time: '00:45', seconds: 45, title: 'Reward Function Design for Packet Loss & Jitter' },
        { time: '01:30', seconds: 90, title: 'Experience Replay Buffer Optimization' },
      ]),
    ],
    [
      'vid-3', 'Module 5.1: Zero-Trust SDP Controller Configuration with WireGuard', 'Offensive Cyber Defense & Zero-Trust Architecture',
      '41:30', '1080p 60FPS', '5 days ago', 2950,
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&q=80&w=600',
      JSON.stringify([
        { time: '00:00', seconds: 0, title: 'Why Traditional VPNs Fail Zero-Trust' },
        { time: '00:30', seconds: 30, title: 'Public Key Cryptography in WireGuard' },
      ]),
    ],
  ];
  for (const v of videos) {
    await dbRun(
      `INSERT INTO video_lectures (id, title, course, duration, resolution, uploaded_at, views, url, poster, chapters) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      v
    );
  }

  // 6. Seed Exams
  const examQuestions = JSON.stringify([
    {
      id: 1,
      question: 'In P4 (Programming Protocol-Independent Packet Processors), which architectural stage handles packet cloning and recirculation before egress queuing?',
      options: ['Parser Engine', 'Ingress Deparser', 'Traffic Manager / Queuing Engine', 'Egress Deparser'],
      correct: 2,
      explanation: 'The Traffic Manager (TM) sits between Ingress and Egress pipelines in the V1Model, performing buffering, queuing, replication, and packet cloning.',
    },
    {
      id: 2,
      question: 'To scale an enterprise training platform to 1,000,000 concurrent active users with sub-50ms latency, which database architecture pattern is critical?',
      options: ['Single monolithic relational database with maximum CPU allocation', 'PgBouncer connection pooling with read-replica clusters and distributed Redis caching', 'Writing all transactional data directly to flat CSV files on NFS', 'Relying solely on client-side localStorage synchronization'],
      correct: 1,
      explanation: 'Connection pooling (PgBouncer), read-replicas for query offloading, and multi-tier Redis caching reduce database locks and allow millions of concurrent queries.',
    },
    {
      id: 3,
      question: 'What is the primary mechanism to protect proprietary training video streams from illegal redistribution and screen capture leaks?',
      options: ['Simply disabling the right-click mouse button in HTML', 'Tokenized DRM signed URLs combined with dynamic student ID steganographic watermarking overlay', 'Uploading all video files directly to an open public FTP folder', 'Using HTTP Basic Authentication without encryption'],
      correct: 1,
      explanation: 'Short-lived signed tokens prevent unauthorized URL sharing, while dynamic client-tied watermarking deters physical and digital screen recording.',
    },
    {
      id: 4,
      question: "In a Zero-Trust Network Architecture (ZTNA), what does the core tenet 'Never Trust, Always Verify' mandate?",
      options: ['Trust any device as long as it is connected via an office Ethernet cable', 'Authenticate and authorize every transaction based on continuous device health, identity, and context, regardless of location', 'Only ask for passwords once a year', 'Grant blanket administrator rights once a user completes multi-factor auth'],
      correct: 1,
      explanation: 'Zero-Trust assumes the network is perpetually hostile; identity, device posture, and session context are verified continuously for every resource access.',
    },
    {
      id: 5,
      question: 'When deploying an automated database disaster recovery pipeline, what does RPO (Recovery Point Objective) measure?',
      options: ['The maximum acceptable amount of data loss measured in time between backup snapshots or WAL logs', 'The total hours required to buy new server hardware', 'The speed of network download cables', 'The number of database tables present'],
      correct: 0,
      explanation: 'RPO specifies the maximum age of files or data transactions that must be recovered from backup storage for normal operations to resume without unacceptable loss.',
    },
  ]);

  await dbRun(
    `INSERT INTO exams (id, title, course, total_questions, duration_minutes, passing_score, difficulty, due_date, attempts_allowed, status, questions)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['exam-net-cert', 'NGNTC Certified Next-Gen Network Architect (NGN-CNA)', 'NET-401', 5, 45, 80, 'Advanced', '2026-12-31', 2, 'Available', examQuestions]
  );

  // 7. Seed Documents & Real Downloadable Artifacts on Disk
  const vaultDir = path.join(env.uploadDir, 'seed');
  fs.mkdirSync(vaultDir, { recursive: true });

  const docs = [
    ['doc-1', '5G Core Standalone Architecture & NFV Specification (v17.4)', 'TXT / Spec', '14.8 KB', 'Architecture Blueprint', 'NET-401', 1240, 'Encrypted AES-256', '5g-core-sa-spec.txt', '2026-10-18'],
    ['doc-2', 'High-Throughput eBPF/XDP Packet Filter Source Code & Lab Guide', 'C Source', '6.2 KB', 'Hands-on Lab', 'NET-401', 980, 'Signature Verified', 'xdp-packet-filter.c', '2026-10-22'],
    ['doc-3', 'PyTorch Model Configuration: Predictive BGP Route Flap Classifier', 'JSON / Config', '4.1 KB', 'AI Model Checkpoint', 'AI-301', 654, 'Restricted Access', 'bgp-classifier-config.json', '2026-10-25'],
    ['doc-4', 'Zero-Trust Infrastructure Hardening Guide & CIS Benchmark', 'TXT / Guide', '8.4 KB', 'Security Standard', 'SEC-601', 2150, 'Encrypted AES-256', 'zero-trust-cis-benchmark.txt', '2026-10-27'],
    ['doc-5', 'Kubernetes Production Manifests for 1M Concurrent Scale', 'YAML', '3.1 KB', 'DevOps / IaC', 'SYS-501', 1890, 'SHA-256 Checksum', 'k8s-hpa-1m-scale.yaml', '2026-10-29'],
  ];

  const sampleContents = {
    '5g-core-sa-spec.txt': 'NGNTC 5G Core Standalone Architecture Blueprint (3GPP Rel-17)\nAMF -> SMF -> UPF Service-Based Architecture over HTTP/2 mTLS.\n',
    'xdp-packet-filter.c': '#include <linux/bpf.h>\nint xdp_drop_malicious(struct xdp_md *ctx) { return XDP_PASS; }\n',
    'bgp-classifier-config.json': JSON.stringify({ model: 'BGP-Transformer-v2', quant: 'FP16', latencyBudgetMs: 0.8 }, null, 2),
    'zero-trust-cis-benchmark.txt': 'NGNTC Zero-Trust CIS Hardening Checklist\n1. Enforce TLS 1.3\n2. Enable RBAC + Short-lived JWTs\n3. Parameterize all DB queries\n',
    'k8s-hpa-1m-scale.yaml': 'apiVersion: autoscaling/v2\nkind: HorizontalPodAutoscaler\nmetadata:\n  name: ngntc-api-hpa\nspec:\n  minReplicas: 20\n  maxReplicas: 1000\n',
  };

  for (const d of docs) {
    const filePath = path.join(vaultDir, d[8]);
    fs.writeFileSync(filePath, sampleContents[d[8]] || `NGNTC Document: ${d[1]}\n`, 'utf8');
    await dbRun(
      `INSERT INTO documents (id, title, type, size, category, course, downloads, security, file_path, original_name, uploaded_by, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [d[0], d[1], d[2], d[3], d[4], d[5], d[6], d[7], filePath, d[8], 'TRN-5012-FAC', d[9]]
    );
  }

  // 8. Seed Payments
  const payments = [
    ['INV-2026-8801', 'NGN-9842-SEC', 'Alex Rahman', 'alex.rahman@enterprise.ngntc.edu', 'AI-301', '$850', 'Paid', 'Credit Card (Visa •••• 4242)', '2026-02-15', '2026-02-15', 0],
    ['INV-2026-8802', 'NGN-9843-SEC', 'Tariq Mansoor', 'tariq.m@globaltelecom.com', 'NET-401', '$460', 'Pending', 'bKash Merchant Pay', '-', '2026-12-20', 1],
    ['INV-2026-8803', 'NGN-9844-SEC', 'Chloe Vane', 'chloe.vane@cloudsec.io', 'SEC-601', '$890', 'Overdue', 'Corporate PO pending', '-', '2026-10-25', 3],
    ['INV-2026-8804', 'NGN-9845-SEC', "Liam O'Connor", 'liam.oc@infra-systems.net', 'SYS-501', '$790', 'Paid', 'PayPal Enterprise', '2026-03-12', '2026-03-12', 0],
    ['INV-2026-8805', 'NGN-9846-GGL', 'Shuvo Sarker', 'shuvosarker2020@gmail.com', 'AI-301', '$425', 'Pending', 'Direct Bank Transfer', '-', '2026-12-25', 0],
  ];
  for (const p of payments) {
    await dbRun(
      `INSERT INTO payments (invoice_id, student_id, student_name, student_email, course_code, amount, status, payment_method, paid_date, due_date, reminders_sent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      p
    );
  }

  // 9. Seed Notifications & Email Logs
  const notifs = [
    ['notif-1', null, 'Live Training Session Starting Soon', "Dr. Elena Rostova's session 'Real-time LLM Telemetry Stream Ingestion' begins on Jitsi Meet.", '15m ago', 'live', true],
    ['notif-2', null, 'Certification Exam Available', 'NGN-CNA Certification Exam is open in your Assessments portal.', '2h ago', 'exam', true],
    ['notif-3', 'NGN-9842-SEC', 'Payment Receipt Confirmed', 'Invoice #INV-2026-8801 has been settled via Secured Gateway.', 'Yesterday', 'payment', false],
    ['notif-4', null, 'Security Shield: Zero-Trust Active', 'Continuous session verification and AES-256 vault protection active.', '2 days ago', 'security', false],
  ];
  for (const n of notifs) {
    await dbRun(
      `INSERT INTO notifications (id, user_id, title, body, time_label, type, unread) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      n
    );
  }

  const emails = [
    ['EML-101', 'shuvosarker2020@gmail.com', 'Shuvo Sarker', 'payment-reminder', 'Action Required: Tuition Payment Due Reminder (AI-301)', 'Today at 09:15 AM', 'Delivered (250 OK)', 'AWS SES / SendGrid'],
    ['EML-102', 'alex.rahman@enterprise.ngntc.edu', 'Alex Rahman', 'certification', 'Congratulations! Your Official NGN-CNA Certificate Has Been Issued', 'Yesterday at 04:30 PM', 'Delivered (250 OK)', 'AWS SES / SendGrid'],
    ['EML-103', 'all-students@ngntc.edu (Cohort Alpha & Beta)', 'Cohort Alpha & Beta Students', 'broadcast', 'System Update: Kernel eBPF 100Gbps Lab Cluster Now Live', '2 days ago', 'Delivered (100% Success)', 'AWS SES Broadcast Queue'],
  ];
  for (const e of emails) {
    await dbRun(
      `INSERT INTO email_logs (id, recipient, recipient_name, type, subject, time_label, status, provider) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      e
    );
  }

  return true;
}

/**
 * Ensures idempotent upgrade data (usernames backfill + upcoming courses) runs safely on existing live databases.
 */
export async function ensureUpgradeCatalogData() {
  const defaultUsernames = [
    ['ADM-001-EXEC', 'admin'],
    ['TRN-5012-FAC', 'elena.rostova'],
    ['TRN-5013-FAC', 'marcus.vance'],
    ['TRN-5014-FAC', 'sarah.jenkins'],
    ['TRN-5015-FAC', 'dmitri.volkov'],
    ['NGN-9842-SEC', 'alex.rahman'],
    ['NGN-9843-SEC', 'tariq.mansoor'],
    ['NGN-9844-SEC', 'chloe.vane'],
    ['NGN-9845-SEC', 'liam.oconnor'],
    ['NGN-9846-GGL', 'shuvosarker2020'],
  ];
  for (const [id, uname] of defaultUsernames) {
    await dbRun(`UPDATE users SET username = ? WHERE id = ? AND (username IS NULL OR username = '')`, [uname, id]).catch(() => {});
  }

  const upcomingCourses = [
    {
      id: 'ngn-ai-402',
      code: 'AI-402',
      title: 'ULTRA AI Multi-Agent Systems & Autonomous Operations',
      track: 'Artificial Intelligence',
      badge: 'Upcoming Batch',
      level: 'Expert',
      duration: '10 Weeks (60 Hours)',
      instructor: 'Dr. Elena Rostova',
      instructor_title: 'Principal AI Research Scientist, MIT / ex-DeepMind',
      instructor_avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200',
      rating: 4.98,
      enrolled_count: 3420,
      price: '$950',
      thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&q=80&w=600',
      description: 'Design production multi-agent AI orchestrators, tool-calling reasoning pipelines, RAG vector telemetry indexes, and autonomous NOC remediation bots.',
      schedule_status: 'Upcoming',
      start_date: 'Starts Jan 12, 2027',
      syllabus: JSON.stringify([
        { week: 'Week 1 - 3', title: 'Multi-Agent Orchestration & Tool Use', topics: ['Agentic State Graphs & Memory', 'Deterministic Verification Loops', 'Tool-Calling Guardrails'] },
        { week: 'Week 4 - 7', title: 'Enterprise RAG & Real-Time Vector Pipelines', topics: ['Hybrid Vector + BM25 Search', 'Low-Latency Embedding Serving', 'Grounded Citation Verification'] },
        { week: 'Week 8 - 10', title: 'Capstone: NGNTC ULTRA AI Platform Assistant', topics: ['Multi-Channel Escalation Workflows', 'Telemetry Integration', 'Scale & Latency Auditing'] },
      ]),
    },
    {
      id: 'ngn-net-502',
      code: 'NET-502',
      title: 'Quantum-Safe Cryptography & 6G Optical Core',
      track: 'Networking',
      badge: 'Upcoming Batch',
      level: 'Expert',
      duration: '12 Weeks (72 Hours)',
      instructor: 'Engr. Marcus Vance',
      instructor_title: 'Chief Network Architect, CCIE #49284 & 3GPP Delegate',
      instructor_avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      rating: 4.94,
      enrolled_count: 2890,
      price: '$980',
      thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=600',
      description: 'Engineer NIST post-quantum TLS/IPsec tunnels, coherent optical DWDM transport, and AI-assisted 6G terahertz radio access fabrics.',
      schedule_status: 'Upcoming',
      start_date: 'Starts Jan 25, 2027',
      syllabus: JSON.stringify([
        { week: 'Week 1 - 4', title: 'Post-Quantum Key Encapsulation (ML-KEM / ML-DSA)', topics: ['Hybrid X25519+Kyber Handshakes', 'IPsec QKD Integration', 'Zero-Downtime PKI Migration'] },
        { week: 'Week 5 - 8', title: 'Optical 800G ZR+ & Coherent DWDM', topics: ['Flex-Grid ROADM Routing', 'Photonic Telemetry Streaming', 'Sub-Millisecond Optical Restoration'] },
        { week: 'Week 9 - 12', title: '6G Open-RAN & Autonomous Slice Assurance', topics: ['Non-Real-Time RIC xApps', 'Sub-ms URLLC Slicing', 'Global Carrier Interconnect Lab'] },
      ]),
    },
  ];

  for (const c of upcomingCourses) {
    const exists = await dbGet('SELECT id FROM courses WHERE id = ?', [c.id]);
    if (!exists) {
      await dbRun(
        `INSERT INTO courses (id, code, title, track, badge, level, duration, instructor, instructor_title, instructor_avatar, rating, enrolled_count, price, thumbnail, description, syllabus, schedule_status, start_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [c.id, c.code, c.title, c.track, c.badge, c.level, c.duration, c.instructor, c.instructor_title, c.instructor_avatar, c.rating, c.enrolled_count, c.price, c.thumbnail, c.description, c.syllabus, c.schedule_status, c.start_date]
      );
    }
  }

  const noticeCnt = await dbGet('SELECT COUNT(*) AS cnt FROM site_notices');
  if (!noticeCnt || Number(noticeCnt.cnt) === 0) {
    const initialNotices = [
      [
        'NTC-BANNER-1',
        'NGNTC ULTRA AI Platform Live',
        'Admissions open for Ongoing & Upcoming AI, 5G/6G Networking, Cloud & Zero-Trust cohorts. Read course books in Book, Word & Flash formats.',
        'banner',
        'info',
        true,
        'all',
        'Marcus Sterling',
        true,
      ],
      [
        'NTC-BOARD-1',
        'Certification & Live Lab Attendance Policy',
        'Students joining Live Classes must wait briefly in the Trainer Approval lobby until admitted. Minimum 80% score required for verified NGN-CNA certification.',
        'notice',
        'warning',
        false,
        'all',
        'Academic Board',
        true,
      ],
    ];
    for (const n of initialNotices) {
      await dbRun(
        `INSERT INTO site_notices (id, title, message, kind, severity, show_as_banner, audience, created_by, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        n
      );
    }
  }
}
