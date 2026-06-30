

import { Button } from "@/components/ui/button.tsx"

import { Link, useLoaderData } from "react-router-dom"
import type { Employee } from "@/types/hris.type.ts"
import EmployeesTable from "@/components/hris/EmployeesTable.tsx"


const Employees = () => {
  const employees = useLoaderData<Employee[]>();

  return (
    <div className="p-5">
      <div className="mb-3 flex justify-end">
        <Link to="create">
          <Button className="cursor-pointer">Add Employee</Button>
        </Link>
      </div>
      {employees ? (
        <EmployeesTable employees={employees} />
      ) : (
        <div className="flex items-center justify-center">No Data</div>
      )}
    </div>
  )
}

export default Employees;