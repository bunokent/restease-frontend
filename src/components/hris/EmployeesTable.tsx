import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import type { EmployeeInfo } from "@/types/hris.type.ts"
import { Edit, EyeIcon} from "lucide-react"
import { Link } from "react-router-dom";
import { Button } from "../ui/button.tsx"

interface Props {
  employees: EmployeeInfo[];
}

const EmployeesTable = ({employees}: Props) => {
 return (
   <Table>
     <TableHeader>
       <TableRow>
         <TableHead className="w-25">Code</TableHead>
         <TableHead>Last Name</TableHead>
         <TableHead>First Name</TableHead>
         <TableHead>Middle Name</TableHead>
         <TableHead>Email</TableHead>
         <TableHead className="text-right">Actions</TableHead>
       </TableRow>
     </TableHeader>
     <TableBody>
       {employees.map((employee) => (
         <TableRow key={employee.id}>
           <TableCell>{employee.code}</TableCell>
           <TableCell>{employee.l_name}</TableCell>
           <TableCell>{employee.f_name}</TableCell>
           <TableCell>{employee.m_name}</TableCell>
           <TableCell>{employee.user?.email}</TableCell>
           <TableCell className="flex justify-end gap-2 text-right">
             <Link to={employee.id}>
               <Button className="cursor-pointer bg-green-600">
                 <EyeIcon />
               </Button>
             </Link>
             <Link to={`${employee.id}/edit`}>
               <Button className="cursor-pointer bg-orange-600">
                 <Edit />
               </Button>
             </Link>
           </TableCell>
         </TableRow>
       ))}
     </TableBody>
   </Table>
 )
}


export default EmployeesTable