import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import AdminIntro, { InstructionCard } from './AdminIntro';

describe('InstructionCard Component', () => {
  const mockInstructions = [
    { label: 'Step 1:', text: 'Do this first.' },
    { label: 'Step 2:', text: 'Then do this.' },
    { text: 'No label here.' },
  ];

  it('renders title and instructions correctly', () => {
    render(
      <InstructionCard title="Test Instructions" instructions={mockInstructions} />
    );

    // Check if title is rendered
    expect(screen.getByText('Test Instructions')).toBeInTheDocument();

    // Check if all instructions are rendered
    expect(screen.getByText('Step 1: Do this first.')).toBeInTheDocument();
    expect(screen.getByText('Step 2: Then do this.')).toBeInTheDocument();
    expect(screen.getByText('No label here.')).toBeInTheDocument();
  });

  it('applies correct styling to title and list items', () => {
    render(
      <InstructionCard title="Test Instructions" instructions={mockInstructions} />
    );

    // Check title styling
    const title = screen.getByText('Test Instructions');
    expect(title).toHaveClass('text-xl', 'font-semibold', 'text-purple-700', 'mb-2');

    // Check list styling
    const list = screen.getByRole('list');
    expect(list).toHaveClass('list-disc', 'list-inside', 'mb-4', 'text-gray-100');

    // Check label styling
    const label = screen.getByText('Step 1:');
    expect(label).toHaveClass('font-semibold');
  });

  it('generates unique keys for list items', () => {
    render(
      <InstructionCard title="Test Instructions" instructions={mockInstructions} />
    );

    const listItems = screen.getAllByRole('listitem');
    expect(listItems).toHaveLength(3);
    // Unique keys are handled by React, so we just verify items render correctly
    expect(listItems[0]).toHaveTextContent('Step 1: Do this first.');
    expect(listItems[1]).toHaveTextContent('Step 2: Then do this.');
    expect(listItems[2]).toHaveTextContent('No label here.');
  });

  it('handles empty instructions array', () => {
    render(<InstructionCard title="Empty Instructions" instructions={[]} />);

    expect(screen.getByText('Empty Instructions')).toBeInTheDocument();
    const list = screen.getByRole('list');
    expect(list.children).toHaveLength(0);
  });
});

describe('AdminIntro Component', () => {
  it('renders both InstructionCard components with correct titles', () => {
    render(<AdminIntro />);

    expect(screen.getByText('Instructions to Add Course')).toBeInTheDocument();
    expect(screen.getByText('Instructions to Add Topic')).toBeInTheDocument();
  });

  it('displays all course instructions', () => {
    render(<AdminIntro />);

    // Check a few course instructions
    expect(screen.getByText('Define Course Details: Set the course title, provide a concise description, and choose whether to activate the course.')).toBeInTheDocument();
    expect(screen.getByText('List Prerequisites: Mention any required knowledge or technologies learners should be familiar with before starting the course.')).toBeInTheDocument();
  });

  it('displays topic instructions', () => {
    render(<AdminIntro />);

    expect(screen.getByText('Select Topic: Create new Title Name or select from predefined topics')).toBeInTheDocument();
  });

  it('applies correct container styling', () => {
    render(<AdminIntro />);

    const containers = screen.getAllByRole('list').map((list) => list.parentElement);
    containers.forEach((container) => {
      expect(container).toHaveClass('p-4', 'border', 'border-gray-300', 'rounded-lg', 'shadow-md');
    });

    const outerDiv = containers[0].parentElement;
    expect(outerDiv).toHaveClass('pl-6');
  });

  it('renders empty container div', () => {
    render(<AdminIntro />);

    const containers = screen.getAllByRole('list').map((list) => list.parentElement);
    const emptyContainer = containers[1].nextElementSibling;
    expect(emptyContainer).toHaveClass('p-4', 'border', 'border-gray-300', 'rounded-lg', 'shadow-md', 'mt-6');
  });
});