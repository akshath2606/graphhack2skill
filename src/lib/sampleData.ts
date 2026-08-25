import { PaperDoc } from '../types';

export const SAMPLE_PAPERS: Omit<PaperDoc, 'id' | 'createdAt' | 'embedding'>[] = [
  {
    title: 'Graph Neural Networks for De Novo Protein Design and Folding Dynamics',
    department: 'Computer Science & AI',
    sourceType: 'paper',
    summary: 'Proposes equivariant graph neural networks to predict 3D protein conformation transitions and optimize synthetic binding interfaces.',
    topics: ['Graph Neural Networks', 'Protein Folding', 'Geometric Deep Learning', 'Representation Learning', 'Equivariant Transformers'],
    authors: ['Dr. Elena Rostova', 'K. Tanaka', 'Marcus Vance'],
    methods: ['Equivariant Graph Convolution', 'Message Passing Neural Networks', 'Molecular Dynamics Simulation'],
    datasets: ['Protein Data Bank (PDB)', 'AlphaFold Structural DB', 'CASP14 Benchmark'],
    rawText: `Abstract: Predicting protein conformational dynamics remains a foundational bottleneck in structural bioinformatics. We introduce FoldGNN, an SE(3)-equivariant graph neural network architecture that models amino acid residues as spatial graph nodes with invariant rotational embeddings. By coupling geometric message passing with multi-scale coordinate refinement, FoldGNN achieves state-of-the-art accuracy in dynamic folding trajectories and de novo interface stability prediction, reducing computational inference time by 140x compared to atomistic molecular dynamics simulations.`
  },
  {
    title: 'Targeted High-Throughput Screening of Protein Interaction Networks in Oncology',
    department: 'Biotechnology & Molecular Medicine',
    sourceType: 'paper',
    summary: 'Profiles kinase-substrate interaction topologies to discover allosteric inhibition sites for resistant oncogenic mutations.',
    topics: ['Protein Interaction Networks', 'Allosteric Inhibition', 'Binding Affinity', 'High-Throughput Screening', 'Protein Folding'],
    authors: ['Prof. Sarah Chen', 'David M. Alvarez', 'L. Wei'],
    methods: ['Mass Spectrometry Proteomics', 'Bioluminescence Resonance Assay', 'Kinase Binding Assays'],
    datasets: ['BioGRID Interactome', 'Cancer Therapeutics Response Portal (CTRP)', 'UniProt Proteome'],
    rawText: `Abstract: Acquired drug resistance against kinase inhibitors frequently arises through secondary mutations that disrupt binding pocket conformations. In this study, we map the global protein-protein interaction network of mutant epidermal growth factor receptor complexes using high-throughput cross-linking mass spectrometry. Our topological network analysis identifies cryptic allosteric pockets and downstream kinase cascades that present novel druggable vulnerabilities, highlighting the necessity of combining structural topology with cellular binding kinetics.`
  },
  {
    title: 'Topological Community Detection and Information Cascades in Complex Social Graphs',
    department: 'Sociology & Network Science',
    sourceType: 'thesis',
    summary: 'Analyzes information diffusion, polarization clusters, and high-order node centrality across multi-layer societal communication graphs.',
    topics: ['Community Detection', 'Information Cascades', 'Graph Topology', 'Complex Networks', 'Representation Learning'],
    authors: ['Maya Lin (PhD Candidate)', 'Advisor: Dr. Robert Sterling'],
    methods: ['Spectral Clustering', 'Higher-Order Graph Markov Models', 'Stochastic Block Modeling'],
    datasets: ['Stanford SNAP Network Data', 'Global Open Discourse Graph', 'Reddit Community Interactions'],
    rawText: `Abstract: How ideas, scientific discoveries, and misinformation permeate decentralized social structures depends heavily on underlying graph topology. This doctoral dissertation develops generalized higher-order community detection frameworks that capture hypergraph interactions and multi-hop diffusion cascades across polarized scientific and social networks. We demonstrate that bridge nodes bridging disparate disciplinary clusters accelerate breakthrough dissemination while resisting echo-chamber fragmentation.`
  },
  {
    title: 'Scalable Sparse Matrix Acceleration for Quantum Many-Body State Simulation',
    department: 'Physics & Applied Mathematics',
    sourceType: 'code',
    summary: 'A high-performance GPU tensor computation engine for distributed Hamiltonian eigensolvers and quantum entanglement tracking.',
    topics: ['Sparse Matrix Computation', 'Quantum Simulation', 'Hamiltonian Eigensolvers', 'GPU Acceleration', 'Tensor Networks'],
    authors: ['Dev Team: Quantum HPC Consortium', 'Lead: Dr. Julian Meyer'],
    methods: ['Block-Lanczos Diagonalization', 'Tensor Network Contraction', 'CUDA Kernel Optimization'],
    datasets: ['QMC Quantum State Repository', 'Spin-Lattice Benchmark Suites'],
    rawText: `README: QuantumSpinX is an open-source high-throughput linear algebra framework designed for simulating non-equilibrium quantum many-body dynamics on distributed GPU clusters. Features custom sparse-matrix-vector multiplication (SpMV) kernels with compressed diagonal storage, memory-efficient Matrix Product State (MPS) contractions, and automated spectral decomposition for lattice systems exceeding 10^8 basis states.`
  },
  {
    title: 'Geometric Deep Learning for Molecular Property Prediction and Drug Discovery',
    department: 'Computational Chemistry & Pharmacology',
    sourceType: 'dataset',
    summary: 'Curated 3D conformational dataset and geometric neural baselines for binding affinity, solubility, and ADMET property benchmarking.',
    topics: ['Geometric Deep Learning', 'Molecular Property Prediction', 'Binding Affinity', 'Drug Discovery', 'Graph Neural Networks'],
    authors: ['Dr. Arthur Pendelton', 'Sofia Ramirez', 'J. Becker'],
    methods: ['3D Coordinate Graph Convolutions', 'Quantum Mechanical DFT Calculations', 'Virtual Screening Assays'],
    datasets: ['ChEMBL Small Molecule Database', 'ZINC20 Curated Set', 'BindingDB Quantitative Kinetics'],
    rawText: `Description: The MolGeo-Bench dataset provides over 450,000 quantum-mechanically calculated 3D molecular conformers with annotated binding affinities against 38 oncological targets, solubility curves, and metabolic clearance rates. Includes baseline benchmark results using spatial equivariant graph networks, facilitating rapid model training for cross-disciplinary computational drug discovery pipelines.`
  }
];
