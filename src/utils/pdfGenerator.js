import jsPDF from 'jspdf';
import 'jspdf-autotable';

export const generateStudentReport = (studentData, courses, attendance, marks) => {
  const doc = new jsPDF();
  
  // Header - Islamic Design
  doc.setFillColor(22, 163, 74); // Islamic green
  doc.rect(0, 0, 210, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('Alif Online Moral Madrassa', 105, 20, { align: 'center' });
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text('Academic Report', 105, 30, { align: 'center' });
  
  // Student Information
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Student Information', 20, 55);
  
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  const infoY = 65;
  doc.text(`Name: ${studentData.name}`, 20, infoY);
  doc.text(`Student ID: ${studentData.studentId}`, 20, infoY + 7);
  doc.text(`Plan Type: ${studentData.planType}`, 20, infoY + 14);
  doc.text(`Subscription: ${studentData.subscriptionStart} to ${studentData.subscriptionEnd}`, 20, infoY + 21);
  
  // Attendance Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Attendance Summary', 20, infoY + 35);
  
  const attendanceData = attendance.map(att => [
    att.courseName,
    att.totalClasses,
    att.attended,
    att.absent,
    `${att.percentage}%`
  ]);
  
  doc.autoTable({
    startY: infoY + 40,
    head: [['Course', 'Total', 'Present', 'Absent', 'Percentage']],
    body: attendanceData,
    theme: 'grid',
    headStyles: { fillColor: [22, 163, 74] },
  });
  
  // Academic Performance
  const finalY = doc.lastAutoTable.finalY + 15;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Academic Performance', 20, finalY);
  
  const marksData = marks.map(mark => [
    mark.courseName,
    mark.assignment || '-',
    mark.quiz || '-',
    mark.midExam || '-',
    mark.finalExam || '-',
    mark.total,
    mark.grade
  ]);
  
  doc.autoTable({
    startY: finalY + 5,
    head: [['Course', 'Assignment', 'Quiz', 'Mid', 'Final', 'Total', 'Grade']],
    body: marksData,
    theme: 'grid',
    headStyles: { fillColor: [22, 163, 74] },
  });
  
  // Footer
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text('Generated on: ' + new Date().toLocaleDateString(), 20, pageHeight - 15);
  doc.text('Alif Online Moral Madrassa - Official Academic Report', 105, pageHeight - 10, { align: 'center' });
  
  // Save
  doc.save(`${studentData.studentId}_report.pdf`);
};

export const generateReceiptPDF = (paymentData) => {
  const doc = new jsPDF();
  
  // Header
  doc.setFillColor(22, 163, 74);
  doc.rect(0, 0, 210, 35, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('Payment Receipt', 105, 20, { align: 'center' });
  
  // Receipt Details
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(12);
  const startY = 55;
  
  doc.text(`Receipt No: ${paymentData.transactionId}`, 20, startY);
  doc.text(`Date: ${paymentData.paymentDate}`, 20, startY + 10);
  doc.text(`Student ID: ${paymentData.studentId}`, 20, startY + 20);
  doc.text(`Student Name: ${paymentData.studentName}`, 20, startY + 30);
  
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Payment Details', 20, startY + 50);
  
  doc.autoTable({
    startY: startY + 55,
    head: [['Description', 'Amount']],
    body: [
      ['Plan Type', paymentData.planType],
      ['Amount Paid', `₹${paymentData.amount}`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [22, 163, 74] },
  });
  
  // Footer
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text('Thank you for your payment!', 105, pageHeight - 20, { align: 'center' });
  doc.text('Alif Online Moral Madrassa', 105, pageHeight - 10, { align: 'center' });
  
  doc.save(`receipt_${paymentData.transactionId}.pdf`);
};
